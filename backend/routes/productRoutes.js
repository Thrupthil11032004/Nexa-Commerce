const express = require('express');
const router = express.Router();
const products = require('../controllers/productController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.get('/', products.list);
router.get('/:id', products.getOne);
router.post('/', authorize('admin', 'manager'), products.create);
router.put('/:id', authorize('admin', 'manager'), products.update);
router.patch('/:id/stock', authorize('admin', 'manager'), products.adjustStock);
router.delete('/:id', authorize('admin'), products.remove);

module.exports = router;
