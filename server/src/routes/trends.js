const express = require('express');
const router = express.Router();
const { getPriceTrends, getCropsAndDistricts } = require('../controllers/trendController');

router.get('/', getPriceTrends);
router.get('/centres', require('../controllers/trendController').centres);
router.get('/board', require('../controllers/trendController').board);
router.get('/meta', getCropsAndDistricts);

module.exports = router;
