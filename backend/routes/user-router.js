const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const jwt = require("jsonwebtoken");
const UserCtrl = require("../controllers/user-ctrl");
const { ensureToken } = require("../methods");

function verifyJWT(req, res, next) {
  const token = req.headers["x-access-token"];
  if (token) {
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
      if (err)
        return res.status(200).json({
          success: false,
          error: err,
          message: "Erreur d'authentification.",
        });
      req.user = {};
      req.user.id = decoded.id;
      req.user.username = decoded.username;
      next();
    });
  } else {
    return res
      .status(200)
      .json({ success: false, message: "Le token est incorrect." });
  }
}

const loginAccountLimiter_ = rateLimit({
  windowMs: 5 * 1000,
  limit: 1,
  message: {
    success: false,
    message: "Veuillez réessayer dans 5 secondes.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});
const loginAccountLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 10,
  message: {
    success: false,
    message: "Veuillez réessayer dans 5 minutes.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});


router.post(
  "/user/login",
  loginAccountLimiter,
  loginAccountLimiter_,
  UserCtrl.loginUser
);
router.get("/user/isloggedin", verifyJWT, UserCtrl.isUserAuth);
router.get("/user/:id", ensureToken, UserCtrl.getUser);
router.put("/user/:id", ensureToken, UserCtrl.updateUser);

module.exports = router;
