const User = require("../models/user-model");
const bcrypt = require("bcrypt");
const ObjectId = require("mongoose").Types.ObjectId;
const jwt = require("jsonwebtoken");

const msgErrServer =
  "Une erreur dans le serveur a eu lieu. Veuillez réessayer.";
const msgErrBodyNotFound = 'Requête invalide, il n\'y a pas de "body".';
const msgSuccFindAccount = "Un utilisateur a été trouvé.";
const msgErrUserNotFound = "Aucun utilisateur n'a été trouvé.";

require("dotenv").config({ path: "../.env", quiet: true });

var max = 999999;
var min = 100000;

var code = Math.floor(Math.random() * (max - min) + min);


loginUser = async (req, res) => {
  const userLoggingIn = req.body;
  if (!userLoggingIn) {
    return res.status(400).json({
      success: false,
      message: msgErrServer,
    });
  } else {
    await User.findOne({
      username: userLoggingIn.username.toLowerCase(),
    }).then((dbUser) => {
      if (dbUser) {
        bcrypt
          .compare(userLoggingIn.password, dbUser.password)
          .then((isCorrect) => {
            if (isCorrect) {
              const payload = {
                id: dbUser._id,
                username: dbUser.username,
                admin: dbUser.admin,
              };

              jwt.sign(
                payload,
                process.env.JWT_SECRET,
                {
                  expiresIn: 2592000,
                },
                (err, token) => {
                  if (err) {
                    return res.status(400).json({
                      success: false,
                      error: err,
                      message: msgErrServer,
                    });
                  } else {
                    return res.status(201).json({
                      success: true,
                      message: "Vous êtes connecté avec succès.",
                      token: token,
                    });
                  }
                }
              );
            } else {
              return res.status(401).json({
                success: false,
                message: "Mot de passe incorrect.",
              });
            }
          });
      } else {
        return res.status(404).json({
          success: false,
          message: "Aucun compte trouvé avec ce nom d'utilisateur.",
        });
      }
    });
  }
};

isUserAuth = async (req, res) => {
  const id = req.user.id;
  if (id) {
    await User.findById(id)
      .then(
        (user) => {
          if (!user) {
            return res.status(200).json({
              success: false,
              message: "Erreur d'authentification.",
            });
          } else {
            return res.status(200).json({
              success: true,
              user: req.user,
            });
          }
        },
        (err) => {
          return res.status(200).json({
            success: false,
            error: err,
            message: "Erreur d'authentification.",
          });
        }
      )
      .catch((err) => console.log(err));
  } else {
    return res.status(200).json({
      success: false,
      message: "Erreur d'authentification.",
    });
  }
};

updateUser = async (req, res) => {
  const user = req.body;
  if (!user) {
    return res.status(400).json({
      success: false,
      messsage: msgErrBodyNotFound,
    });
  } else {
    const id = req.params.id;
    if (ObjectId.isValid(id)) {
      if (user.password) {
        user.password = await bcrypt
          .hash(user.password, 12)
          .catch((err) => console.log(err));
      }

      User.findByIdAndUpdate(id, user)
        .then(
          (user) => {
            if (!user) {
              return res.status(404).json({
                success: false,
                message: msgErrUserNotFound,
              });
            } else {
              return res.status(200).json({
                success: true,
                message: `Mot de passe mis à jour.`,
              });
            }
          },
          (err) => {
            console.log(err);
            return res.status(500).json({
              success: false,
              message: msgErrServer,
            });
          }
        )
        .catch((err) => console.log(err));
    } else {
      return res.status(404).json({
        success: false,
        message: "L'id n'est pas valide.",
      });
    }
  }
};

getUser = async (req, res) => {
  const id = req.params.id;
  if (id) {
    if (ObjectId.isValid(id)) {
      await User.findById(id)
        .then(
          (user) => {
            if (!user) {
              return res.status(404).json({
                success: false,
                message: msgErrUserNotFound,
              });
            } else {
              return res.status(200).json({
                success: true,
                message: msgSuccFindAccount,
                user: user,
              });
            }
          },
          (err) => {
            return res.status(400).json({
              success: false,
              message: msgErrServer,
              error: err,
            });
          }
        )
        .catch((err) => console.log(err));
    }
  } else {
    return res.status(400).json({
      success: false,
      message: msgErrServer,
    });
  }
};

module.exports = {
  loginUser,
  updateUser,
  getUser,
  isUserAuth,
};
