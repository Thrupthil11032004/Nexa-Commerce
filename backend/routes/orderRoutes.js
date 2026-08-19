const express = require('express');
const router = express.Router();
const orders = require('../controllers/orderController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.get('/', orders.list);
router.get('/:id', orders.getOne);
router.post('/', orders.create);
router.patch('/:id/status', authorize('admin', 'manager'), orders.updateStatus);
router.delete('/:id', authorize('admin'), orders.remove);

module.exports = router;
