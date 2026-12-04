const express = require('express');
const router = express.Router();
const ProductCtrl = require('../controllers/product-ctrl');
const { ensureToken, requireAdmin } = require('../methods');

router.get('/product', ProductCtrl.getProduct);
router.get('/product/:id', ProductCtrl.getProduct);
router.delete("/product/:id", ensureToken, requireAdmin, ProductCtrl.deleteProduct);
router.put("/product/:id", ensureToken, requireAdmin, ProductCtrl.editProduct);
router.post('/product', ensureToken, requireAdmin, ProductCtrl.postProduct);

module.exports = router;