const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const Order = require('../models/Order');
const pay = require('../services/payments');
router.get('/config', (req, res) =>
  res.json({ enabled: pay.enabled(), test: process.env.RAZORPAY_MODE === 'test' }),
);
router.post(
  '/:id([a-f0-9]{24})/:action(start|verify|sync)',
  authenticate,
  authorize('admin', 'buyer', 'farmer'),
  async (req, res) => {
    const { action, id } = req.params;
    const { _id } = req.user;
    const role = req.user.role === 'consumer' ? 'buyer' : req.user.role;
    if (!pay.enabled()) return res.status(503).json({ message: 'Online payment unavailable.' });
    if (action !== 'sync' && role !== 'buyer') return res.sendStatus(403);
    try {
      let order = await Order.findOne({
        _id: id,
        paymentMethod: pay.method,
        ...(role === 'admin' ? {} : { [role + 'Id']: _id }),
      });
      if (!order) return res.sendStatus(404);
      if (action === 'verify') {
        const { razorpay_payment_id: pid, razorpay_signature: sig } = req.body || {};
        if (
          !order.gatewayOrder ||
          typeof pid !== 'string' ||
          !/^pay_[a-zA-Z0-9]+$/.test(pid) ||
          !pay.validSignature(order.gatewayOrder + '|' + pid, sig, process.env.RAZORPAY_KEY_SECRET)
        )
          return res.status(400).json({ message: 'Invalid payment confirmation.' });
      }
      if (action === 'start' && order.status !== 'cancelled' && order.paymentStatus === 'pending')
        order = await pay.start(order);
      order = await pay.reconcile(order);
      const checkout =
        action === 'start' && order.paymentStatus === 'pending' && order.status !== 'cancelled'
          ? {
              order_id: order.gatewayOrder,
              key: process.env.RAZORPAY_KEY_ID,
              amount: pay.amount(order),
              currency: 'INR',
            }
          : undefined;
      res.json({
        checkout,
        status: order.paymentStatus,
        refund: order.refund?.status,
        cancelled: order.status === 'cancelled',
      });
    } catch {
      res
        .status(502)
        .json({ message: 'Could not verify with Razorpay. Check payment status before retrying.' });
    }
  },
);
async function webhook(req, res) {
  if (
    !pay.enabled() ||
    !Buffer.isBuffer(req.body) ||
    !pay.validSignature(
      req.body,
      req.get('x-razorpay-signature'),
      process.env.RAZORPAY_WEBHOOK_SECRET,
    )
  )
    return res.sendStatus(400);
  try {
    const { payload } = JSON.parse(req.body);
    const payment = payload?.payment?.entity;
    const refund = payload?.refund?.entity;
    const gatewayOrder = payment?.order_id || payload?.order?.entity?.id;
    const filter =
      typeof gatewayOrder === 'string'
        ? { gatewayOrder }
        : typeof refund?.payment_id === 'string'
          ? { gatewayPayment: refund.payment_id }
          : null;
    if (filter) {
      const order = await Order.findOne(filter);
      if (order) {
        if (
          refund &&
          order.paymentStatus === 'paid' &&
          !['approved', 'processing', 'received', 'failed'].includes(order.refund?.status)
        ) {
          // Recheck provider-side refunds before recording externally initiated reversals.
          const list = await pay.gateway('payments/' + order.gatewayPayment + '/refunds');
          if (
            list.items.some(
              (r) =>
                r.id === refund.id &&
                r.payment_id === order.gatewayPayment &&
                r.amount === pay.amount(order) &&
                r.currency === 'INR',
            )
          ) {
            await Order.updateOne(
              { _id: order.id, 'refund.status': { $nin: ['approved', 'received', 'failed'] } },
              { $set: { 'refund.status': 'processing' } },
            );
          }
        }
        const current = await pay.reconcile(await Order.findById(order.id));
        if (payment?.captured && current.paymentStatus !== 'paid') return res.sendStatus(503);
      }
    }
    res.sendStatus(200);
  } catch {
    res.sendStatus(503);
  }
}
module.exports = { router, webhook };
