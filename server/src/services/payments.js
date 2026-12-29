const Order = require('../models/Order');
const crypto = require('node:crypto');
const method = 'Razorpay';
function enabled() {
  const {
    RAZORPAY_KEY_ID: id,
    RAZORPAY_KEY_SECRET: key,
    RAZORPAY_WEBHOOK_SECRET: hook,
    RAZORPAY_MODE: mode,
  } = process.env;
  const live =
    process.env.NODE_ENV === 'production' &&
    process.env.VERCEL_ENV !== 'preview' &&
    process.env.APP_ENV !== 'staging';
  return Boolean(
    key &&
    hook &&
    hook !== key &&
    ['test', 'live'].includes(mode) &&
    id?.startsWith('rzp_' + mode + '_') &&
    (mode === 'test' ? !live : live && process.env.APP_ENV === 'production'),
  );
}
function validSignature(body, signature, key) {
  if (!key || typeof signature !== 'string' || !/^[a-f0-9]{64}$/.test(signature)) return false;
  const expected = crypto.createHmac('sha256', key).update(body).digest();
  return crypto.timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}
async function gateway(path, body, headers = {}) {
  if (!enabled()) throw Error('Payments unavailable');
  const auth = Buffer.from(
    process.env.RAZORPAY_KEY_ID + ':' + process.env.RAZORPAY_KEY_SECRET,
  ).toString('base64');
  const response = await fetch('https://api.razorpay.com/v1/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Basic ' + auth, 'Content-Type': 'application/json', ...headers },
    signal: AbortSignal.timeout(10000),
    redirect: 'error',
    body: body && JSON.stringify(body),
  });
  if (!response.ok) throw Error('Gateway request failed');
  return response.json();
}
const amount = (o) => o.totalPaise ?? Math.round(o.totalAmount * 100);
async function start(order, send = gateway) {
  if (order.gatewayOrder) return order;
  const data = await send('orders', { amount: amount(order), currency: 'INR', receipt: order.id });
  if (
    !/^order_[a-zA-Z0-9]+$/.test(data.id) ||
    data.amount !== amount(order) ||
    data.currency !== 'INR'
  )
    throw Error('Invalid gateway order');
  // Only expose the winning gateway ID, even if two tabs open checkout simultaneously.
  return (
    (await Order.findOneAndUpdate(
      {
        _id: order._id,
        gatewayOrder: null,
        status: { $ne: 'cancelled' },
        paymentStatus: 'pending',
      },
      { $set: { gatewayOrder: data.id } },
      { returnDocument: 'after' },
    )) || Order.findById(order._id)
  );
}
async function refund(order, send) {
  const path = 'payments/' + order.gatewayPayment + '/refund';
  const existing = await send(path + 's');
  const match = (r) =>
    r.amount === amount(order) && r.payment_id === order.gatewayPayment && r.currency === 'INR';
  let result = existing.items.find(match);
  if (!result && order.refund.status === 'approved') {
    result = await send(
      path,
      { amount: amount(order), receipt: order.id },
      { 'X-Refund-Idempotency': order.id },
    );
  }
  if (!result || !match(result)) throw Error('Unable to verify refund');
  const status = { processed: 'received', pending: 'processing', failed: 'failed' }[result.status];
  if (!status) throw Error('Unknown refund status');
  return (
    (await Order.findOneAndUpdate(
      { _id: order._id, 'refund.status': order.refund.status },
      { $set: { 'refund.status': status, gatewayRefund: result.id } },
      { returnDocument: 'after' },
    )) || Order.findById(order.id)
  );
}
async function reconcile(order, send = gateway) {
  if (!order?.gatewayOrder || order.paymentMethod !== method) return order;
  if (order.paymentStatus === 'pending') {
    const data = await send('orders/' + order.gatewayOrder + '/payments');
    const payment = data.items.find(
      (p) =>
        p.order_id === order.gatewayOrder &&
        p.currency === 'INR' &&
        p.amount === amount(order) &&
        p.captured === true &&
        ['captured', 'refunded'].includes(p.status),
    );
    if (!payment) return order;
    const values = { paymentStatus: 'paid', paidAt: new Date(), gatewayPayment: payment.id };
    if (order.status === 'cancelled' || payment.status === 'refunded')
      values.refund = { status: 'approved', reason: 'Gateway reversal', requestedAt: new Date() };
    const updated = await Order.findOneAndUpdate(
      {
        _id: order._id,
        status: order.status,
        paymentStatus: 'pending',
        gatewayOrder: order.gatewayOrder,
      },
      {
        $set: values,
        $push: {
          timeline: {
            status: order.status,
            updatedBy: 'Razorpay',
            note: 'Payment captured.',
            timestamp: new Date(),
          },
        },
      },
      { returnDocument: 'after' },
    );
    order = updated || (await Order.findById(order.id));
    if (order.paymentStatus === 'pending') throw Error('Order changed during payment');
  }
  if (['approved', 'processing', 'failed'].includes(order.refund?.status))
    return refund(order, send);
  return order;
}
async function settle(order) {
  if (order.paymentMethod === method && order.refund?.status === 'approved') {
    try {
      return await reconcile(order);
    } catch {
      return order;
    }
  }
  return order;
}
module.exports = { enabled, validSignature, method, amount, start, reconcile, settle, gateway };
