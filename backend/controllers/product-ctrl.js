const Product = require("../models/product-model");
const ObjectId = require("mongoose").Types.ObjectId;

const msgErrServer =
  "Une erreur dans le serveur a eu lieu. Veuillez réessayer.";
const msgErrBodyNotFound = 'Requête invalide, il n\'y a pas de "body".';
const msgSuccFindProduct = "Un produit a été trouvé.";
const msgErrProductNotFound = "Aucun produit n'a été trouvé.";

// A JSON object body (not an array): its fields are used as product fields.
const isPlainBody = (body) =>
  typeof body === "object" && body !== null && !Array.isArray(body);

const postProduct = async (req, res) => {
  const product = req.body;

  if (!product) {
    return res.status(400).json({
      success: false,
      message: msgErrBodyNotFound,
    });
  } else if (!isPlainBody(product) || typeof product.name !== "string") {
    return res.status(400).json({
      success: false,
      message: "Nom du produit invalide.",
    });
  } else {
    let takenproductname;
    try {
      takenproductname = await Product.findOne({
        name: product.name,
      });
    } catch (err) {
      console.error(err);
      return res.status(400).json({
        success: false,
        message: msgErrServer,
      });
    }

    if (takenproductname) {
      return res.status(400).json({
        success: false,
        message: "Nom du produit déjà utilisé.",
      });
    }

    const dbProduct = new Product({...product});

    await dbProduct
      .save()
      .then(() => {
        return res.status(201).json({
          success: true,
          message: "Produit enregistré.",
        });
      })
      .catch((err) => {
        console.error(err);
        return res.status(400).json({
          success: false,
          message: msgErrServer,
        });
      });
  }
};

const getProduct = async (req, res) => {
  const id = req.params.id;

  if (id) {
    if (ObjectId.isValid(id)) {
      await Product.findById(id)
        .then(
          (product) => {
            if (!product) {
              return res.status(404).json({
                success: false,
                message: msgErrProductNotFound,
              });
            } else {
              return res.status(200).json({
                success: true,
                message: msgSuccFindProduct,
                product: product,
              });
            }
          },
          (err) => {
            console.error(err);
            return res.status(400).json({
              success: false,
              message: msgErrServer,
            });
          }
        )
        .catch((err) => console.log(err));
    } else {
      return res.status(400).json({
        success: false,
        message: "L'id est invalide.",
      });
    }
  } else {
    await Product.find({})
      .then(
        (products) => {
          if (!products.length) {
            return res.status(404).json({
              success: false,
              message: "Il n'y a pas de produit d'enregistré.",
            });
          } else {
            return res.status(200).json({
              success: true,
              products,
              n: products.length,
              message:
                products.length +
                ` ${
                  products.length > 1
                    ? "produits ont été trouvés."
                    : "produit a été trouvé."
                }`,
            });
          }
        },
        (err) => {
          console.error(err);
          return res.status(400).json({
            success: false,
            message: msgErrServer,
          });
        }
      )
      .catch((err) => console.log(err));
  }
};

const deleteProduct = async (req, res) => {
  const id = req.params.id;

  if (id) {
    if (ObjectId.isValid(id)) {
      await Product.findByIdAndDelete(id)
        .then(
          (product) => {
            if (!product) {
              return res.status(404).json({
                success: false,
                message: msgErrProductNotFound,
              });
            } else {
              return res.status(200).json({
                success: true,
                message: "Produit supprimé.",
              });
            }
          },
          (err) => {
            console.error(err);
            return res.status(400).json({
              success: false,
              message: msgErrServer,
            });
          }
        )
        .catch((err) => console.log(err));
    } else {
      return res.status(400).json({
        success: false,
        message: "L'ID est invalide.",
      });
    }
  } else {
    return res.status(400).json({
      success: false,
      message: "Aucune ID indiqué.",
    });
  }
};

const editProduct = async (req, res) => {
  const data = req.body;
  const id = req.params.id;

  if (!isPlainBody(data)) {
    return res.status(400).json({
      success: false,
      message: msgErrBodyNotFound,
    });
  } else if (id) {
    if (ObjectId.isValid(id)) {
      await Product.findByIdAndUpdate(id, data)
        .then(
          (product) => {
            if (!product) {
              return res.status(404).json({
                success: false,
                message: msgErrProductNotFound,
              });
            } else {
              return res.status(200).json({
                success: true,
                message: "Produit mis à jour.",
              });
            }
          },
          (err) => {
            console.error(err);
            return res.status(400).json({
              success: false,
              message: msgErrServer,
            });
          }
        )
        .catch((err) => console.log(err));
    } else {
      return res.status(400).json({
        success: false,
        message: "L'ID est invalide.",
      });
    }
  } else {
    return res.status(400).json({
      success: false,
      message: "Aucune ID indiqué.",
    });
  }
};

module.exports = {
  postProduct,
  getProduct,
  deleteProduct,
  editProduct,
};
