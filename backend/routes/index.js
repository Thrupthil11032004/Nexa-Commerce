const express = require('express');
const router = express.Router();

const generic = require('./genericRoutes');

router.use('/auth', require('./authRoutes'));
router.use('/customer-auth', require('./customerAuthRoutes'));
router.use('/storefront', require('./storefrontRoutes'));
router.use('/dashboard', require('./dashboardRoutes'));
router.use('/customers', require('./customerRoutes'));
router.use('/products', require('./productRoutes'));
router.use('/orders', require('./orderRoutes'));
router.use('/users', require('./userRoutes'));
router.use('/ml', require('./mlRoutes'));
router.use('/uploads', require('./uploadRoutes'));

router.use('/categories', generic.categoryRoutes);
router.use('/brands', generic.brandRoutes);
router.use('/suppliers', generic.supplierRoutes);
router.use('/warehouses', generic.warehouseRoutes);
router.use('/coupons', generic.couponRoutes);
router.use('/campaigns', generic.campaignRoutes);
router.use('/reviews', generic.reviewRoutes);
router.use('/returns', generic.returnRoutes);
router.use('/notifications', generic.notificationRoutes);
router.use('/payments', generic.paymentRoutes);
router.use('/activity-logs', generic.activityLogRoutes);
router.use('/settings', generic.settingRoutes);

module.exports = router;
