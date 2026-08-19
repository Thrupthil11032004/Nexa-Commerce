const express = require('express');
const router = express.Router();
const dashboard = require('../controllers/dashboardController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.get('/kpis', dashboard.getKpis);
router.get('/revenue-trend', dashboard.getRevenueTrend);
router.get('/sales-by-category', dashboard.getSalesByCategory);
router.get('/top-products', dashboard.getTopProducts);
router.get('/order-status-breakdown', dashboard.getOrderStatusBreakdown);
router.get('/sales-by-geography', dashboard.getSalesByGeography);
router.get('/payment-methods', dashboard.getPaymentMethodBreakdown);
router.get('/customer-segments', dashboard.getCustomerSegments);

module.exports = router;
