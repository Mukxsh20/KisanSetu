const express = require('express');
const router = express.Router();
const {
  getListings,
  getListingById,
  createListing,
  updateListing,
  deleteListing,
  getMyListings,
} = require('../controllers/listingController');
const { authenticate, authorize, optionalAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Public listing browsing with optional auth
router.get('/', optionalAuth, getListings);
router.get('/farmer/mine', authenticate, authorize('farmer'), getMyListings);
router.get('/:id', optionalAuth, getListingById);

// Farmer produce CRUD
router.post('/', authenticate, authorize('farmer'), upload.array('images', 5), createListing);
router.put('/:id', authenticate, authorize('farmer', 'admin'), upload.array('images', 5), updateListing);
router.delete('/:id', authenticate, authorize('farmer', 'admin'), deleteListing);

module.exports = router;
