const jwt = require("jsonwebtoken");
const User = require("./models/user-model");

module.exports.ensureToken = async function (req, res, next) {
  const token = req.headers["x-access-token"];
  if (token) {
    jwt.verify(token, process.env.JWT_SECRET, async (err, decoded) => {
      if (err)
        return res.status(400).json({
          success: false,
          error: err,
          message: "erreur d'authentification",
        });

      const id = decoded.id;

      if (id) {
        await User.findById(id)
          .then(
            (user) => {
              if (!user) {
                return res.status(404).json({
                  success: false,
                  message: "erreur d'authentification",
                });
              } else {
                return next();
              }
            },
            (err) => {
              return res.status(400).json({
                success: false,
                error: err,
                message: "erreur d'authentification",
              });
            }
          )
          .catch((err) => console.log(err));
      } else {
        return res.status(404).json({
          success: false,
          message: "erreur d'authentification",
        });
      }
    });
  } else {
    return res
      .status(403)
      .json({
        success: false,
        message: "le token est incorrect",
      });
  }
};
