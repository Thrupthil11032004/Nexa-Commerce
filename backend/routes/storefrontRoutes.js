const express = require('express');
const router = express.Router();
const store = require('../controllers/storefrontController');
const { authenticateCustomer } = require('../middleware/auth');

// Public catalog browsing — no login required
router.get('/products', store.listProducts);
router.get('/products/:id', store.getProduct);
router.get('/categories', store.listCategories);

// Everything below requires a logged-in customer
router.use(authenticateCustomer);

router.get('/cart', store.getCart);
router.post('/cart', store.addToCart);
router.put('/cart/:id', store.updateCartItem);
router.delete('/cart/:id', store.removeCartItem);

router.get('/wishlist', store.getWishlist);
router.post('/wishlist', store.toggleWishlist);

router.post('/orders', store.placeOrder);
router.get('/orders', store.listMyOrders);
router.get('/orders/:id', store.getMyOrder);

router.post('/reviews', store.addReview);

module.exports = router;
