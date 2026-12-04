const jwt = require("jsonwebtoken");
const User = require("./models/user-model");

// Checks the token of the x-access-token header and loads its user from the
// database. The user document is stored on req.authUser for the next handlers.
module.exports.ensureToken = async function (req, res, next) {
  const token = req.headers["x-access-token"];
  if (!token) {
    return res.status(403).json({
      success: false,
      message: "le token est incorrect",
    });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: "erreur d'authentification",
    });
  }

  const id = decoded && decoded.id;
  if (!id) {
    return res.status(404).json({
      success: false,
      message: "erreur d'authentification",
    });
  }

  let user;
  try {
    user = await User.findById(id);
  } catch (err) {
    console.error(err);
    return res.status(400).json({
      success: false,
      message: "erreur d'authentification",
    });
  }

  if (!user) {
    return res.status(404).json({
      success: false,
      message: "erreur d'authentification",
    });
  }

  req.authUser = user;
  return next();
};

// Lets the request through only when the user loaded by ensureToken has
// admin set to true in the database. The admin value inside the token is
// not used.
module.exports.requireAdmin = function (req, res, next) {
  if (!req.authUser || req.authUser.admin !== true) {
    return res.status(403).json({
      success: false,
      message: "action réservée aux administrateurs",
    });
  }
  return next();
};

// True when the authenticated user may read or change the account with this
// id: their own account, or any account for an admin.
module.exports.canAccessAccount = function (req, id) {
  const user = req.authUser;
  if (!user) return false;
  if (user.admin === true) return true;
  return user._id.equals(id);
};

module.exports.isNonEmptyString = function (value) {
  return typeof value === "string" && value.length > 0;
};
