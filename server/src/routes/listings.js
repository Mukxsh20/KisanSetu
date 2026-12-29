const express = require('express');
const router = express.Router();
const { z } = require('zod');
const {
  bulkListings,
  getListings,
  getListingById,
  createListing,
  updateListing,
  deleteListing,
  getMyListings,
} = require('../controllers/listingController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate, createListingSchema } = require('../middleware/validate');
const upload = require('../middleware/upload');

// Public listing browsing
router.get('/', getListings);
router.get('/farmer/mine', authenticate, authorize('farmer'), getMyListings);
router.get('/:id', getListingById);

router.post(
  '/bulk',
  authenticate,
  authorize('farmer'),
  validate(
    z.object({
      rows: z.array(createListingSchema.strict()).min(1).max(50),
    }),
  ),
  bulkListings,
);
// Farmer produce CRUD
router.post(
  '/',
  authenticate,
  authorize('farmer'),
  upload.receive,
  validate(createListingSchema),
  upload.prepare,
  createListing,
);
router.put(
  '/:id',
  authenticate,
  authorize('farmer', 'admin'),
  upload.receive,
  validate(
    createListingSchema
      .partial()
      .extend({
        variety: z.string().optional(),
        category: createListingSchema.shape.category.removeDefault().optional(),
        farmingType: createListingSchema.shape.farmingType.removeDefault().optional(),
        description: z.string().optional(),
        village: z.string().optional(),
        revision: z.number().int().nonnegative().optional(),
        paused: z.boolean().optional(),
        quantityKg: z.coerce.number().min(0).max(1e7).multipleOf(0.001).optional(),
        deliveryDays: createListingSchema.shape.deliveryDays.nullable(),
        deliveryFee: createListingSchema.shape.deliveryFee.nullable(),
      })
      .strict(),
  ),
  upload.prepare,
  updateListing,
);
router.delete('/:id', authenticate, authorize('farmer', 'admin'), deleteListing);

module.exports = router;
