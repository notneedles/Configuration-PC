const User = require("../models/user-model");
const bcrypt = require("bcrypt");
const ObjectId = require("mongoose").Types.ObjectId;
const jwt = require("jsonwebtoken");
const { canAccessAccount, isNonEmptyString } = require("../methods");

const msgErrServer =
  "Une erreur dans le serveur a eu lieu. Veuillez réessayer.";
const msgErrBodyNotFound = 'Requête invalide, il n\'y a pas de "body".';
const msgSuccFindAccount = "Un utilisateur a été trouvé.";
const msgErrUserNotFound = "Aucun utilisateur n'a été trouvé.";
const msgErrAccountForbidden = "Vous n'avez pas accès à ce compte.";

const loginUser = async (req, res) => {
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

const isUserAuth = async (req, res) => {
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

// Changes the password of an account. Only the password field of the body is
// used; every other field is ignored.
const updateUser = async (req, res) => {
  const body = req.body;
  if (!body) {
    return res.status(400).json({
      success: false,
      message: msgErrBodyNotFound,
    });
  }

  const id = req.params.id;
  if (!ObjectId.isValid(id)) {
    return res.status(404).json({
      success: false,
      message: "L'id n'est pas valide.",
    });
  }

  if (!canAccessAccount(req, id)) {
    return res.status(403).json({
      success: false,
      message: msgErrAccountForbidden,
    });
  }

  const password = body.password;
  if (!isNonEmptyString(password)) {
    return res.status(400).json({
      success: false,
      message: "Mot de passe invalide.",
    });
  }

  let user;
  try {
    const hash = await bcrypt.hash(password, 12);
    user = await User.findByIdAndUpdate(id, { password: hash });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: msgErrServer,
    });
  }

  if (!user) {
    return res.status(404).json({
      success: false,
      message: msgErrUserNotFound,
    });
  }

  return res.status(200).json({
    success: true,
    message: `Mot de passe mis à jour.`,
  });
};

// Returns an account without its password hash.
const getUser = async (req, res) => {
  const id = req.params.id;
  if (!ObjectId.isValid(id)) {
    return res.status(400).json({
      success: false,
      message: "L'id est invalide.",
    });
  }

  if (!canAccessAccount(req, id)) {
    return res.status(403).json({
      success: false,
      message: msgErrAccountForbidden,
    });
  }

  let user;
  try {
    user = await User.findById(id).select("-password");
  } catch (err) {
    console.error(err);
    return res.status(400).json({
      success: false,
      message: msgErrServer,
    });
  }

  if (!user) {
    return res.status(404).json({
      success: false,
      message: msgErrUserNotFound,
    });
  }

  return res.status(200).json({
    success: true,
    message: msgSuccFindAccount,
    user: user,
  });
};

module.exports = {
  loginUser,
  updateUser,
  getUser,
  isUserAuth,
};
