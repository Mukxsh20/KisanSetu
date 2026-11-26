const express = require('express');
const router = express.Router();
const { getPriceTrends, getCropsAndDistricts } = require('../controllers/trendController');

router.get('/', getPriceTrends);
router.get('/meta', getCropsAndDistricts);

module.exports = router;
