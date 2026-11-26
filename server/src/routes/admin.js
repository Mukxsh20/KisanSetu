const express = require('express');
const router = express.Router();
const {
  getPendingFarmers,
  verifyFarmer,
  getFlaggedListings,
  unflagListing,
  getPlatformStats,
} = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');

// All admin routes require admin role
router.use(authenticate, authorize('admin'));

router.get('/farmers/pending', getPendingFarmers);
router.patch('/farmers/:id/verify', verifyFarmer);
router.get('/flagged-listings', getFlaggedListings);
router.patch('/listings/:id/unflag', unflagListing);
router.get('/stats', getPlatformStats);

module.exports = router;
