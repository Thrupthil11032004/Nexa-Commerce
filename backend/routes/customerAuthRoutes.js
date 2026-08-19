const express = require('express');
const router = express.Router();
const customerAuth = require('../controllers/customerAuthController');
const { authenticateCustomer } = require('../middleware/auth');

router.post('/register', customerAuth.register);
router.post('/login', customerAuth.login);
router.get('/me', authenticateCustomer, customerAuth.me);
router.put('/me', authenticateCustomer, customerAuth.updateMe);
router.post('/forgot-password', customerAuth.forgotPassword);
router.post('/reset-password', customerAuth.resetPassword);

module.exports = router;
