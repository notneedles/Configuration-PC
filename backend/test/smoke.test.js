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
const User = require("../models/user-model");

const MONGODB_URL =
  process.env.MONGODB_URL || "mongodb://127.0.0.1:27017/configuration-pc-test";
const JWT_SECRET = "smoke-test-secret";
const USERNAME = "smoketest";
const PASSWORD = "first-password";
const NEW_PASSWORD = "second-password";

let server;
let serverOutput = "";
let baseUrl;
let userId;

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

async function api(method, route, { token, body } = {}) {
  const headers = {};
  if (token) headers["x-access-token"] = token;
  if (body !== undefined) headers["content-type"] = "application/json";
  const res = await fetch(baseUrl + route, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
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
    assert.equal(r.json.success, false);
    assert.equal(r.json.message, "erreur d'authentification");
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
