const express = require('express');
const router = express.Router();
const {
  createOrder,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
  getFarmerEarnings,
} = require('../controllers/orderController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate, createOrderSchema, updateOrderStatusSchema } = require('../middleware/validate');

router.post('/', authenticate, authorize('buyer'), validate(createOrderSchema), createOrder);
router.get('/mine', authenticate, getMyOrders);
router.get('/farmer/earnings', authenticate, authorize('farmer'), getFarmerEarnings);
router.get('/:id', authenticate, getOrderById);
router.patch(
  '/:id/status',
  authenticate,
  authorize('farmer', 'admin'),
  validate(updateOrderStatusSchema),
  updateOrderStatus
);

module.exports = router;
