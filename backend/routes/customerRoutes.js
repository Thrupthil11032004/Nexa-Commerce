const express = require('express');
const router = express.Router();
const customers = require('../controllers/customerController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.get('/', customers.list);
router.get('/:id', customers.getOne);
router.post('/', authorize('admin', 'manager'), customers.create);
router.put('/:id', authorize('admin', 'manager'), customers.update);
router.delete('/:id', authorize('admin'), customers.remove);

module.exports = router;
