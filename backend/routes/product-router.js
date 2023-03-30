const express = require('express');
const router = express.Router();
const ProductCtrl = require('../controllers/product-ctrl');
const { ensureToken } = require('../methods');

router.get('/product', ProductCtrl.getProduct);
router.get('/product/:id', ProductCtrl.getProduct);
router.delete("/product/:id", ensureToken, ProductCtrl.deleteProduct);
router.put("/product/:id", ensureToken, ProductCtrl.editProduct);
router.post('/product', ensureToken, ProductCtrl.postProduct);

module.exports = router;