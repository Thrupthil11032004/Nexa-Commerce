const express = require('express');
const router = express.Router();
const ml = require('../controllers/mlController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.get('/forecast/sales', ml.getSalesForecast);
router.get('/segments/customers', ml.getCustomerSegments);

module.exports = router;
