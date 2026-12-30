const router = require('express').Router();
const { z } = require('zod');
const { authenticate, authorize } = require('../middleware/auth');
const { validate, createOrderSchema } = require('../middleware/validate');
const Shopping = require('../models/Shopping');
const Listing = require('../models/Listing');

const id = z.string().regex(/^[a-f0-9]{24}$/);
const item = z.object({
  id,
  crop: z.string().max(250),
  price: z.number().finite().positive(),
  qty: createOrderSchema.shape.quantityKg,
});
const items = z
  .array(item)
  .max(50)
  .refine((rows) => new Set(rows.map((row) => row.id)).size === rows.length);
const address = createOrderSchema.shape.deliveryAddress.extend({
  label: z.string().trim().min(1).max(40),
  contactPhone: z.string().regex(/^\+?[0-9]{10,15}$/),
  pincode: z.string().regex(/^[0-9]{6}$/),
});
const changes = z
  .object({
    revision: z.number().int().nonnegative(),
    cart: items.optional(),
    saved: items.optional(),
    addresses: z.array(address).max(10).optional(),
  })
  .strict();

// Refresh all visible prices in one request, including out-of-stock listings.
router.post('/quote', validate(z.object({ ids: z.array(id).max(50) })), async (req, res, next) => {
  try {
    const listings = await Listing.find({
      _id: { $in: req.body.ids },
      ...(await require('../services/availability')()),
    })
      .select(
        'demo crop variety quantityKg pricePerKg deliveryFee deliveryDays images category status farmerId',
      )
      .populate('farmerId', 'name verified location.district')
      .lean();
    res.json({ listings });
  } catch (err) {
    next(err);
  }
});

router.use(authenticate, authorize('buyer'));
router.get('/', async (req, res, next) => {
  try {
    const shopping = await Shopping.findById(req.user._id);
    res.json(shopping || new Shopping({ _id: req.user._id }));
  } catch (err) {
    next(err);
  }
});

router.put('/', validate(changes), async (req, res, next) => {
  const { revision, ...fields } = req.body;
  try {
    const updated = await Shopping.findOneAndUpdate(
      { _id: req.user._id, revision },
      { $set: fields, $inc: { revision: 1 } },
      { upsert: revision === 0, returnDocument: 'after', runValidators: true },
    );
    if (updated) return res.json(updated);
  } catch (err) {
    if (err.code !== 11000) return next(err);
  }
  return res
    .status(409)
    .json({ message: 'Your basket changed elsewhere. Review it and try again.' });
});

module.exports = router;
