const express = require('express');
const router = express.Router();
const {
  refundOrder,
  reviewOrder,
  createOrder,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
  getFarmerEarnings,
} = require('../controllers/orderController');
const { authenticate, authorize } = require('../middleware/auth');
const {
  validate,
  checkoutSchema,
  reviewSchema,
  createOrderSchema,
  updateOrderStatusSchema,
} = require('../middleware/validate');

router.post('/', authenticate, authorize('buyer'), validate(createOrderSchema), createOrder);
router.post('/checkout', authenticate, authorize('buyer'), validate(checkoutSchema), createOrder);
router.post(
  '/:id/cancel',
  authenticate,
  authorize('buyer'),
  (req, res, next) => {
    req.body = { status: 'cancelled', note: 'Cancelled by buyer before dispatch.' };
    next();
  },
  updateOrderStatus,
);
const { z } = require('zod');
router.post(
  '/:id/refund',
  authenticate,
  authorize('buyer', 'farmer'),
  validate(
    z.discriminatedUnion('action', [
      z.object({ action: z.literal('request'), reason: z.string().trim().min(3).max(500) }),
      z.object({ action: z.literal('approve') }),
      z.object({ action: z.literal('decline') }),
      z.object({ action: z.literal('received') }),
    ]),
  ),
  refundOrder,
);
router.get('/mine', authenticate, getMyOrders);
router.get('/farmer/earnings', authenticate, authorize('farmer'), getFarmerEarnings);
router.get('/:id', authenticate, getOrderById);
router.post('/:id/review', authenticate, authorize('buyer'), validate(reviewSchema), reviewOrder);
router.patch(
  '/:id/status',
  authenticate,
  authorize('farmer', 'admin'),
  validate(updateOrderStatusSchema),
  updateOrderStatus,
);

module.exports = router;
