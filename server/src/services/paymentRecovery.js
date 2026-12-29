const Order = require('../models/Order');
const Listing = require('../models/Listing');
const { reconcile, method } = require('./payments');
const unpaid = { paymentMethod: method, status: 'pending', paymentStatus: 'pending' };
async function expire(id, before) {
  return Order.db.transaction(async (session) => {
    const order = await Order.findOneAndUpdate(
      { _id: id, ...unpaid, createdAt: { $lte: before } },
      {
        $set: { status: 'cancelled' },
        $push: {
          timeline: {
            status: 'cancelled',
            note: 'Online payment window expired.',
            timestamp: new Date(),
            updatedBy: 'System',
          },
        },
      },
      { session },
    );
    if (!order) return false;
    const listing = await Listing.findById(order.listingId).session(session);
    if (!listing) throw Error('Missing listing');
    listing.quantityKg = Math.round((listing.quantityKg + order.quantityKg) * 1000) / 1000;
    listing.status = 'available';
    await listing.save({ session });
    return true;
  });
}
async function recover() {
  const now = Date.now();
  const before = new Date(now - 30 * 60000);
  let errors = 0,
    expired = 0,
    checked = 0;
  const cursor = Order.find({
    paymentMethod: method,
    $or: [
      { paymentStatus: 'pending', status: 'pending' },
      {
        paymentStatus: 'pending',
        status: 'cancelled',
        gatewayOrder: { $exists: true },
        updatedAt: { $gte: new Date(now - 3 * 86400000) },
      },
      { 'refund.status': { $in: ['approved', 'processing'] } },
    ],
  }).cursor();
  for await (const item of cursor) {
    try {
      // Leave stock reserved if the provider cannot confirm the current payment state.
      const order = await reconcile(item);
      checked++;
      if (
        order.status === 'pending' &&
        order.paymentStatus === 'pending' &&
        order.createdAt <= before &&
        (await expire(order.id, before))
      )
        expired++;
    } catch {
      errors++;
      console.error('Payment review needed for order', item.id);
    }
  }
  return { checked, expired, errors };
}
module.exports = { recover, expire };
