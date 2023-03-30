const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const Product = new Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  component: { type: Array, required: false },
  link: { type: String, required: false },
  imageURL: { type: String, required: true },
  price: { type: Number, required: true },
  star: { type: Number, required: true },
  type: { type: String, required: true },
  selected: { type: Boolean, required: false, default: false} 
});

module.exports = mongoose.model("products", Product);