// End-to-end smoke test: starts the real server (index.js) against a real
// MongoDB and calls the HTTP API with the built-in fetch.
//
// MONGODB_URL must point to a disposable database: it is dropped before and
// after the test. Defaults to a local MongoDB without credentials.

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const net = require("node:net");
const path = require("node:path");
const { setTimeout: sleep } = require("node:timers/promises");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/user-model");
const Product = require("../models/product-model");

const MONGODB_URL =
  process.env.MONGODB_URL || "mongodb://127.0.0.1:27017/configuration-pc-test";
const JWT_SECRET = "smoke-test-secret";
const USERNAME = "smoketest";
const PASSWORD = "first-password";
const NEW_PASSWORD = "second-password";
const MEMBER_USERNAME = "member";
const MEMBER_PASSWORD = "member-password";
const MEMBER_NEW_PASSWORD = "member-new-password";

let server;
let serverOutput = "";
let baseUrl;
let userId;
let memberId;
let memberToken;

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function waitForServer(url, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(`server exited early:\n${serverOutput}`);
    }
    try {
      await fetch(url);
      return;
    } catch {
      await sleep(200);
    }
  }
  throw new Error(`server did not start within ${timeoutMs} ms:\n${serverOutput}`);
}

async function api(method, route, { token, body, raw } = {}) {
  const headers = {};
  if (token) headers["x-access-token"] = token;
  if (body !== undefined || raw !== undefined)
    headers["content-type"] = "application/json";
  const res = await fetch(baseUrl + route, {
    method,
    headers,
    body:
      raw !== undefined
        ? raw
        : body === undefined
          ? undefined
          : JSON.stringify(body),
    // Every request must get an answer: a hanging route fails the test.
    signal: AbortSignal.timeout(5000),
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = undefined;
  }
  return { status: res.status, json, text };
}

before(async () => {
  await mongoose.connect(MONGODB_URL);
  await mongoose.connection.dropDatabase();
  const user = await User.create({
    username: USERNAME,
    password: await bcrypt.hash(PASSWORD, 12),
    ip: "127.0.0.1",
    admin: true,
  });
  userId = user._id.toString();

  // A second account without admin rights. Its token is signed here with the
  // test secret (the login route allows one request per 5 seconds). It claims
  // admin: true, which the server must ignore: only the database counts.
  const member = await User.create({
    username: MEMBER_USERNAME,
    password: await bcrypt.hash(MEMBER_PASSWORD, 12),
    ip: "127.0.0.1",
    admin: false,
  });
  memberId = member._id.toString();
  memberToken = jwt.sign(
    { id: memberId, username: MEMBER_USERNAME, admin: true },
    JWT_SECRET,
    { expiresIn: 3600 }
  );

  const port = await freePort();
  baseUrl = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, ["index.js"], {
    cwd: path.join(__dirname, ".."),
    env: { ...process.env, MONGODB_URL, JWT_SECRET, PORT: String(port) },
    stdio: ["ignore", "pipe", "pipe"],
  });
  server.stdout.on("data", (d) => (serverOutput += d));
  server.stderr.on("data", (d) => (serverOutput += d));
  await waitForServer(baseUrl + "/");
});

after(async () => {
  if (server && server.exitCode === null) {
    const exited = new Promise((resolve) => server.once("exit", resolve));
    server.kill("SIGTERM");
    await exited;
  }
  if (serverOutput) console.log("--- server output ---\n" + serverOutput);
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

const product = {
  name: "PC Gamer Test",
  description: "Configuration de test",
  component: ["CPU", "GPU"],
  link: "https://example.com/pc",
  imageURL: "https://example.com/pc.png",
  price: 999,
  star: 4,
  type: "gaming",
};

test("API smoke test", async (t) => {
  let token;
  let productId;

  await t.test("public product listing on an empty database", async () => {
    const r = await api("GET", "/product");
    assert.equal(r.status, 404);
    assert.deepEqual(r.json, {
      success: false,
      message: "Il n'y a pas de produit d'enregistré.",
    });
  });

  await t.test("login returns a token", async () => {
    const r = await api("POST", "/user/login", {
      body: { username: USERNAME.toUpperCase(), password: PASSWORD },
    });
    assert.equal(r.status, 201);
    assert.equal(r.json.success, true);
    assert.equal(r.json.message, "Vous êtes connecté avec succès.");
    assert.equal(typeof r.json.token, "string");
    token = r.json.token;
  });

  await t.test("second login within 5 seconds is rate limited", async () => {
    const r = await api("POST", "/user/login", {
      body: { username: USERNAME, password: PASSWORD },
    });
    assert.equal(r.status, 429);
    assert.deepEqual(r.json, {
      success: false,
      message: "Veuillez réessayer dans 5 secondes.",
    });
  });

  await t.test("isloggedin with and without token", async () => {
    let r = await api("GET", "/user/isloggedin");
    assert.equal(r.status, 200);
    assert.deepEqual(r.json, {
      success: false,
      message: "Le token est incorrect.",
    });

    r = await api("GET", "/user/isloggedin", { token });
    assert.equal(r.status, 200);
    assert.deepEqual(r.json, {
      success: true,
      user: { id: userId, username: USERNAME },
    });
  });

  await t.test("protected route without token and with a bad token", async () => {
    let r = await api("POST", "/product", { body: product });
    assert.equal(r.status, 403);
    assert.deepEqual(r.json, {
      success: false,
      message: "le token est incorrect",
    });

    r = await api("POST", "/product", { token: token + "x", body: product });
    assert.equal(r.status, 400);
    assert.deepEqual(r.json, {
      success: false,
      message: "erreur d'authentification",
    });
  });

  await t.test("error answers do not contain the error object", async () => {
    let r = await api("GET", "/user/isloggedin", { token: token + "x" });
    assert.equal(r.status, 200);
    assert.deepEqual(r.json, {
      success: false,
      message: "Erreur d'authentification.",
    });

    r = await api("PUT", `/user/${userId}`, { token, raw: "{not json" });
    assert.equal(r.status, 400);
    assert.deepEqual(r.json, { success: false, message: "Requête invalide." });
  });

  await t.test("create a product", async () => {
    const r = await api("POST", "/product", { token, body: product });
    assert.equal(r.status, 201);
    assert.deepEqual(r.json, { success: true, message: "Produit enregistré." });
  });

  await t.test("duplicate product name is refused", async () => {
    const r = await api("POST", "/product", { token, body: product });
    assert.equal(r.status, 400);
    assert.deepEqual(r.json, {
      success: false,
      message: "Nom du produit déjà utilisé.",
    });
  });

  await t.test("a product name given as an object is refused", async () => {
    const r = await api("POST", "/product", {
      token,
      body: { ...product, name: { $gt: "" } },
    });
    assert.equal(r.status, 400);
    assert.deepEqual(r.json, {
      success: false,
      message: "Nom du produit invalide.",
    });
    assert.equal(await Product.countDocuments(), 1);
  });

  await t.test("list and read the product", async () => {
    let r = await api("GET", "/product");
    assert.equal(r.status, 200);
    assert.equal(r.json.success, true);
    assert.equal(r.json.n, 1);
    assert.equal(r.json.message, "1 produit a été trouvé.");
    assert.equal(r.json.products.length, 1);
    assert.equal(r.json.products[0].name, product.name);
    assert.equal(r.json.products[0].selected, false);
    productId = r.json.products[0]._id;

    r = await api("GET", `/product/${productId}`);
    assert.equal(r.status, 200);
    assert.equal(r.json.success, true);
    assert.equal(r.json.message, "Un produit a été trouvé.");
    assert.equal(r.json.product._id, productId);
    assert.equal(r.json.product.price, product.price);
    assert.deepEqual(r.json.product.component, product.component);
  });

  await t.test("invalid and unknown product ids", async () => {
    let r = await api("GET", "/product/not-an-id");
    assert.equal(r.status, 400);
    assert.deepEqual(r.json, { success: false, message: "L'id est invalide." });

    r = await api("GET", `/product/${new mongoose.Types.ObjectId()}`);
    assert.equal(r.status, 404);
    assert.deepEqual(r.json, {
      success: false,
      message: "Aucun produit n'a été trouvé.",
    });
  });

  await t.test("a non-admin cannot create, edit or delete a build", async () => {
    const forbidden = {
      success: false,
      message: "action réservée aux administrateurs",
    };

    let r = await api("POST", "/product", {
      token: memberToken,
      body: { ...product, name: "PC du membre" },
    });
    assert.equal(r.status, 403);
    assert.deepEqual(r.json, forbidden);

    r = await api("PUT", `/product/${productId}`, {
      token: memberToken,
      body: { price: 1 },
    });
    assert.equal(r.status, 403);
    assert.deepEqual(r.json, forbidden);

    r = await api("DELETE", `/product/${productId}`, { token: memberToken });
    assert.equal(r.status, 403);
    assert.deepEqual(r.json, forbidden);

    const products = await Product.find({}).lean();
    assert.equal(products.length, 1);
    assert.equal(products[0].name, product.name);
    assert.equal(products[0].price, product.price);
  });

  await t.test("update the product", async () => {
    let r = await api("PUT", `/product/${productId}`, {
      token,
      body: { price: 1234 },
    });
    assert.equal(r.status, 200);
    assert.deepEqual(r.json, { success: true, message: "Produit mis à jour." });

    r = await api("GET", `/product/${productId}`);
    assert.equal(r.json.product.price, 1234);
  });

  await t.test("read a user with a token", async () => {
    const r = await api("GET", `/user/${userId}`, { token });
    assert.equal(r.status, 200);
    assert.equal(r.json.success, true);
    assert.equal(r.json.message, "Un utilisateur a été trouvé.");
    assert.equal(r.json.user.username, USERNAME);
    assert.equal(r.json.user.admin, true);
    assert.equal("password" in r.json.user, false);
  });

  await t.test("an admin can read another account", async () => {
    const r = await api("GET", `/user/${memberId}`, { token });
    assert.equal(r.status, 200);
    assert.equal(r.json.success, true);
    assert.equal(r.json.user._id, memberId);
    assert.equal(r.json.user.username, MEMBER_USERNAME);
    assert.equal("password" in r.json.user, false);
  });

  await t.test("a user cannot read or change another account", async () => {
    const forbidden = {
      success: false,
      message: "Vous n'avez pas accès à ce compte.",
    };
    const adminBefore = await User.findById(userId).lean();

    let r = await api("GET", `/user/${userId}`, { token: memberToken });
    assert.equal(r.status, 403);
    assert.deepEqual(r.json, forbidden);

    r = await api("PUT", `/user/${userId}`, {
      token: memberToken,
      body: { password: "taken-over" },
    });
    assert.equal(r.status, 403);
    assert.deepEqual(r.json, forbidden);

    const afterUpdate = await User.findById(userId).lean();
    assert.equal(afterUpdate.password, adminBefore.password);
  });

  await t.test("a user can read their own account, without the hash", async () => {
    const r = await api("GET", `/user/${memberId}`, { token: memberToken });
    assert.equal(r.status, 200);
    assert.equal(r.json.success, true);
    assert.equal(r.json.message, "Un utilisateur a été trouvé.");
    assert.equal(r.json.user.username, MEMBER_USERNAME);
    assert.equal(r.json.user.admin, false);
    assert.equal("password" in r.json.user, false);
  });

  await t.test("changing an account only changes its password", async () => {
    let r = await api("PUT", `/user/${memberId}`, {
      token: memberToken,
      body: { password: MEMBER_NEW_PASSWORD, admin: true, username: "x" },
    });
    assert.equal(r.status, 200);
    assert.deepEqual(r.json, {
      success: true,
      message: "Mot de passe mis à jour.",
    });

    const member = await User.findById(memberId).lean();
    assert.equal(member.admin, false);
    assert.equal(member.username, MEMBER_USERNAME);
    assert.equal(await bcrypt.compare(MEMBER_NEW_PASSWORD, member.password), true);

    // Still not an admin, whatever the token says.
    r = await api("POST", "/product", {
      token: memberToken,
      body: { ...product, name: "PC du membre" },
    });
    assert.equal(r.status, 403);
  });

  await t.test("the new password must be a non-empty string", async () => {
    const hashBefore = (await User.findById(memberId).lean()).password;
    for (const body of [
      {},
      { password: "" },
      { password: 123 },
      { password: { $ne: null } },
      { password: ["a"] },
    ]) {
      const r = await api("PUT", `/user/${memberId}`, {
        token: memberToken,
        body,
      });
      assert.equal(r.status, 400, JSON.stringify(body));
      assert.deepEqual(r.json, {
        success: false,
        message: "Mot de passe invalide.",
      });
    }
    assert.equal((await User.findById(memberId).lean()).password, hashBefore);
  });

  await t.test("invalid user ids answer 400 quickly", async () => {
    let r = await api("GET", "/user/not-an-id", { token: memberToken });
    assert.equal(r.status, 400);
    assert.deepEqual(r.json, { success: false, message: "L'id est invalide." });

    r = await api("GET", "/user/not-an-id", { token });
    assert.equal(r.status, 400);

    r = await api("GET", `/user/${new mongoose.Types.ObjectId()}`, { token });
    assert.equal(r.status, 404);
    assert.deepEqual(r.json, {
      success: false,
      message: "Aucun utilisateur n'a été trouvé.",
    });
  });

  await t.test("change the password, then log in with it", async () => {
    let r = await api("PUT", `/user/${userId}`, {
      token,
      body: { password: NEW_PASSWORD },
    });
    assert.equal(r.status, 200);
    assert.deepEqual(r.json, {
      success: true,
      message: "Mot de passe mis à jour.",
    });

    // The login route allows one request per 5 seconds.
    await sleep(5500);
    r = await api("POST", "/user/login", {
      body: { username: USERNAME, password: NEW_PASSWORD },
    });
    assert.equal(r.status, 201);
    assert.equal(r.json.success, true);
  });

  await t.test("login refuses missing and non-string values", async () => {
    const bodies = [
      { username: USERNAME },
      { password: NEW_PASSWORD },
      { username: { $ne: null }, password: NEW_PASSWORD },
      { username: USERNAME, password: { $ne: null } },
      { username: [USERNAME], password: [NEW_PASSWORD] },
      { username: 123, password: 456 },
    ];
    for (const body of bodies) {
      // The login route allows one request per 5 seconds.
      await sleep(5500);
      const r = await api("POST", "/user/login", { body });
      assert.equal(r.status, 400, JSON.stringify(body));
      assert.deepEqual(r.json, {
        success: false,
        message: "Nom d'utilisateur ou mot de passe invalide.",
      });

      // The server is still running and answering.
      const next = await api("GET", `/product/${new mongoose.Types.ObjectId()}`);
      assert.equal(next.status, 404);
      assert.equal(server.exitCode, null);
    }
    assert.doesNotMatch(serverOutput, /Unhandled|UnhandledPromiseRejection/i);
  });

  await t.test("delete the product", async () => {
    let r = await api("DELETE", `/product/${productId}`, { token });
    assert.equal(r.status, 200);
    assert.deepEqual(r.json, { success: true, message: "Produit supprimé." });

    r = await api("GET", `/product/${productId}`);
    assert.equal(r.status, 404);
  });

  await t.test("every origin is allowed by CORS", async () => {
    const res = await fetch(baseUrl + "/product", {
      headers: { origin: "https://example.org" },
      signal: AbortSignal.timeout(5000),
    });
    assert.equal(
      res.headers.get("access-control-allow-origin"),
      "https://example.org"
    );
  });

  await t.test("unknown path", async () => {
    const r = await api("GET", "/does-not-exist");
    assert.equal(r.status, 404);
    assert.match(r.text, /Cannot GET \/does-not-exist/);
  });
});
