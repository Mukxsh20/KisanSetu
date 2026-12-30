const Order = require('../models/Order');
const Listing = require('../models/Listing');
const { isDeepStrictEqual } = require('node:util');

function fail(status, message) {
  throw Object.assign(new Error(message), { httpStatus: status });
}

function orderError(res, error) {
  if (error.httpStatus)
    return res.status(error.httpStatus).json({ success: false, message: error.message });
  console.error('Order write failed', error.name, error.code);
  return res.status(503).json({
    success: false,
    message: 'Order service unavailable. Check your orders before retrying.',
  });
}

const Shopping = require('../models/Shopping');

async function reserve(session, item, availability, fields) {
  const { listingId, quantityKg, expectedPrice, expectedDeliveryFee } = item;
  const listing = await Listing.findOne({
    _id: listingId,
    ...availability,
    status: 'available',
    pricePerKg: expectedPrice,
    deliveryFee: expectedDeliveryFee,
    quantityKg: { $gte: quantityKg },
  }).session(session);
  if (!listing) fail(409, 'Stock, price or delivery fee changed. Review the updated basket.');

  if (Boolean(listing.demo) !== (fields.paymentMethod === 'Demo checkout'))
    fail(409, 'Check out demo and real produce separately. Demo orders cannot accept payment.');

  const grams = Math.round(quantityKg * 1000);
  const remaining = (Math.round(listing.quantityKg * 1000) - grams) / 1000;
  const change = await Listing.updateOne(
    {
      _id: listingId,
      quantityKg: listing.quantityKg,
      status: 'available',
    },
    {
      $set: { quantityKg: remaining, status: remaining >= 1 ? 'available' : 'sold_out' },
      $inc: { __v: 1 },
    },
    { session },
  );
  if (!change.modifiedCount) fail(409, 'Stock changed. Please retry.');

  const pricePaise = Math.round(listing.pricePerKg * 100);
  const subtotal = Number((BigInt(pricePaise) * BigInt(grams) + 500n) / 1000n);
  const totalPaise = subtotal + Math.round((listing.deliveryFee || 0) * 100);
  const totalAmount = totalPaise / 100;
  const { key } = require('../services/marketPrices');
  const { state, district } = listing.location;
  const marketKey = key(state, district, listing.crop);
  const quote = await require('../models/PriceHistory')
    .findOne({
      marketKey,
      source: 'mandi_api',
      date: { $gte: new Date(Date.now() - 7 * 86400000) },
    })
    .sort({ date: -1 })
    .select('avgPrice date')
    .session(session)
    .lean();
  return new Order({
    origin: {
      district,
      state,
      harvestDate: listing.harvestDate,
      farmingType: listing.farmingType,
      mandiDate: quote?.date,
      mandiPrice: quote?.avgPrice,
    },
    ...fields,
    listingId,
    farmerId: listing.farmerId,
    quantityKg,
    crop: listing.crop,
    variety: listing.variety,
    deliveryFee: listing.deliveryFee,
    deliveryDays: listing.deliveryDays,
    agreedPrice: listing.pricePerKg,
    totalAmount,
    totalPaise,
  }).save({ session });
}

const payments = require('../services/payments');
async function createOrder(req, res) {
  const buyerId = req.user._id;
  const key = req.get('Idempotency-Key');
  if (!/^[a-zA-Z0-9_-]{16,100}$/.test(key || '')) {
    return res.status(400).json({ success: false, message: 'A checkout key is required.' });
  }
  const { paymentMethod, deliveryAddress, cartRevision } = req.body;
  const items = req.body.items || [req.body];
  const findPrevious = () =>
    Order.find({
      buyerId,
      $or: [{ checkoutKey: key }, { checkoutGroup: key }],
    }).sort({ lineNumber: 1 });
  try {
    let result;
    try {
      result = await Order.db.transaction(async (session) => {
        const previous = await findPrevious().session(session);
        if (previous.length) return { orders: previous };

        if (cartRevision !== undefined) {
          const basket = await Shopping.findOne({ _id: buyerId, revision: cartRevision }).session(
            session,
          );
          if (
            !basket ||
            !items.every((item) =>
              basket.cart.some((row) => row.id === item.listingId && row.qty === item.quantityKg),
            )
          ) {
            fail(409, 'Your basket changed. Review the latest selection.');
          }
          const ids = new Set(items.map((item) => item.listingId));
          basket.cart = basket.cart.filter((row) => !ids.has(row.id));
          basket.revision++;
          await basket.save({ session });
        }

        if (paymentMethod === payments.method && !payments.enabled())
          fail(503, 'Online payments unavailable. Choose another method.');
        const orders = [];
        const availability = await require('../services/availability')(session);
        // Sequential writes share one transaction. The first line owns the unique retry key.
        for (const [index, item] of items.entries()) {
          orders.push(
            await reserve(session, item, availability, {
              buyerId,
              paymentMethod,
              deliveryAddress,
              checkoutGroup: key,
              lineNumber: index,
              checkoutKey: index ? key + ':' + index : key,
            }),
          );
        }
        return { orders, created: true };
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
      const orders = await findPrevious();
      if (!orders.length) throw error;
      result = { orders };
    }
    const { orders, created } = result;
    if (
      !created &&
      (orders.length !== items.length ||
        orders.some((order, index) => {
          const item = items[index];
          return (
            !order.listingId.equals(item.listingId) ||
            order.quantityKg !== item.quantityKg ||
            order.agreedPrice !== item.expectedPrice ||
            (order.deliveryFee ?? null) !== item.expectedDeliveryFee ||
            order.paymentMethod !== paymentMethod ||
            !isDeepStrictEqual(order.toObject().deliveryAddress, deliveryAddress)
          );
        }))
    )
      fail(409, 'Checkout key already used for another order.');
    return res.status(created ? 201 : 200).json({ success: true, order: orders[0], orders });
  } catch (error) {
    return orderError(res, error);
  }
}

function orderForViewer(order, user) {
  if (order.paymentMethod !== 'Demo checkout' || ['buyer', 'consumer'].includes(user.role))
    return order;
  const { buyerId, deliveryAddress, ...details } = order.toObject();
  return details;
}

// GET /api/orders/mine (Role-aware: Farmer sees sales, Buyer/Consumer sees purchases, Admin sees all)
const getMyOrders = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    let filter = {};
    if (req.user.role === 'farmer') {
      filter.farmerId = req.user._id;
    } else if (req.user.role === 'buyer' || req.user.role === 'consumer') {
      filter.buyerId = req.user._id;
    } // Admin sees all

    // Summary covers all statuses for this account. The page can load concurrently.
    const summaryQuery = Order.aggregate([
      { $match: { ...filter } },
      {
        $group: {
          _id: null,
          purchases: { $sum: 1 },
          active: {
            $sum: { $cond: [{ $in: ['$status', ['pending', 'confirmed', 'in_transit']] }, 1, 0] },
          },
          delivered: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } },
          spent: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$paymentStatus', 'paid'] },
                    { $ne: ['$status', 'cancelled'] },
                    { $ne: ['$refund.status', 'received'] },
                  ],
                },
                '$totalAmount',
                0,
              ],
            },
          },
        },
      },
    ]);
    if (status && status !== 'all') {
      filter.status = status;
    }

    const pageQuery = Order.find(filter)
      .populate('listingId')
      .populate('buyerId', 'username name phone location')
      .populate('farmerId', 'username name phone location verified')
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limitNum);
    const [[summary], orders, filteredCount] = await Promise.all([
      summaryQuery,
      pageQuery,
      filter.status ? Order.countDocuments(filter) : null,
    ]);
    const totalCount = filteredCount ?? summary?.purchases ?? 0;
    return res.status(200).json({
      success: true,
      summary,
      count: orders.length,
      totalCount,
      totalPages: Math.ceil(totalCount / limitNum) || 1,
      currentPage: pageNum,
      orders: orders.map((order) => orderForViewer(order, req.user)),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch orders',
    });
  }
};

// GET /api/orders/:id
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('listingId')
      .populate('buyerId', 'username name phone location')
      .populate('farmerId', 'username name phone location verified');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Authorization check
    const isBuyer = order.buyerId?._id?.toString() === req.user._id.toString();
    const isFarmer = order.farmerId?._id?.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isBuyer && !isFarmer && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view this order.',
      });
    }

    return res.status(200).json({
      success: true,
      order: orderForViewer(order, req.user),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error fetching order details',
    });
  }
};

const transitions = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['in_transit', 'cancelled'],
  in_transit: ['delivered'],
  delivered: [],
  cancelled: [],
};

async function updateOrderStatus(req, res) {
  const { status, note, paymentStatus } = req.body;
  try {
    const updated = await Order.db.transaction(async (session) => {
      const order = await Order.findById(req.params.id).session(session);
      if (!order) fail(404, 'Order not found.');
      if (['buyer', 'consumer'].includes(req.user.role)) {
        if (
          !order.buyerId.equals(req.user._id) ||
          status !== 'cancelled' ||
          paymentStatus !== undefined
        ) {
          fail(403, 'Only your own orders can be cancelled.');
        }
      } else if (req.user.role !== 'admin' && !order.farmerId.equals(req.user._id)) {
        fail(403, 'Only the seller or an administrator can update this order.');
      }
      if (
        order.paymentMethod === 'Demo checkout' &&
        (status !== 'cancelled' || paymentStatus !== undefined)
      )
        fail(409, 'Demo orders cannot be paid or fulfilled.');
      if (paymentStatus !== undefined) {
        if (
          order.paymentMethod === payments.method ||
          status !== 'delivered' ||
          order.status !== 'delivered' ||
          paymentStatus !== 'paid' ||
          order.paymentStatus !== 'pending'
        ) {
          fail(409, 'Confirm receipt separately after delivery.');
        }
        order.paymentStatus = 'paid';
        order.paidAt = new Date();
      } else {
        if (!transitions[order.status]?.includes(status)) fail(409, 'Invalid order transition.');
        if (
          order.paymentMethod === payments.method &&
          order.paymentStatus !== 'paid' &&
          status !== 'cancelled'
        )
          fail(409, 'Wait for Razorpay to confirm payment.');
        if (status === 'cancelled') {
          if (order.paymentStatus === 'paid') {
            if (order.paymentMethod !== payments.method)
              fail(409, 'Paid orders require reconciliation.');
            order.refund = {
              status: 'approved',
              requestedAt: new Date(),
              reason: 'Cancelled before dispatch',
            };
          }
          const listing = await Listing.findById(order.listingId).session(session);
          if (!listing) fail(409, 'Unable to restore stock.');
          listing.quantityKg = Math.round((listing.quantityKg + order.quantityKg) * 1000) / 1000;
          listing.status = 'available';
          await listing.save({ session });
        }
        order.status = status;
      }
      order.timeline.push({
        status,
        updatedBy: req.user.role,
        timestamp: new Date(),
        note: paymentStatus ? 'Payment receipt confirmed.' : note || 'Order marked ' + status,
      });
      if (req.user.role === 'admin')
        await require('../models/Audit').record(
          session,
          req.user,
          paymentStatus ? 'Payment confirmed' : 'Order ' + status,
          'Order',
          order._id,
          note,
        );
      return order.save({ session });
    });
    return res.json({
      success: true,
      order: orderForViewer(await payments.settle(updated), req.user),
    });
  } catch (error) {
    return orderError(res, error);
  }
}

// GET /api/orders/farmer/earnings
const getFarmerEarnings = async (req, res) => {
  try {
    const farmerId = req.user._id;

    const orders = await Order.find({ farmerId, paymentMethod: { $ne: 'Demo checkout' } }).populate(
      'listingId',
      'crop variety',
    );

    let totalGMV = 0;
    let completedGMV = 0;
    let totalDelivered = 0;
    let totalPending = 0;
    let totalInTransit = 0;

    const cropSales = Object.create(null);

    orders.forEach((order) => {
      if (order.status === 'cancelled' || order.refund?.status === 'received') return;
      totalGMV += order.totalAmount;
      if (order.status === 'delivered') {
        if (order.paymentStatus === 'paid') completedGMV += order.totalAmount;
        totalDelivered++;
      } else if (order.status === 'pending') {
        totalPending++;
      } else if (order.status === 'in_transit' || order.status === 'confirmed') {
        totalInTransit++;
      }

      const cropName = order.listingId?.crop || 'Produce';
      cropSales[cropName] = (cropSales[cropName] || 0) + order.totalAmount;
    });

    const cropBreakdown = Object.keys(cropSales).map((crop) => ({
      crop,
      revenue: cropSales[crop],
    }));

    return res.status(200).json({
      success: true,
      summary: {
        totalGMV,
        completedGMV,
        totalOrders: orders.length,
        totalDelivered,
        totalPending,
        totalInTransit,
        cropBreakdown,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error computing earnings summary',
    });
  }
};

async function reviewOrder(req, res, next) {
  try {
    const order = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        buyerId: req.user._id,
        status: 'delivered',
        'review.rating': { $exists: false },
      },
      { $set: { review: req.body } },
    );
    if (!order)
      return res
        .status(409)
        .json({ message: 'Only your delivered, unreviewed orders can be reviewed.' });
    res.status(201).json({ success: true });
  } catch (error) {
    next(error);
  }
}

// This records an agreement between buyer and grower. It does not transfer funds.
async function refundOrder(req, res, next) {
  const buyer = ['buyer', 'consumer'].includes(req.user.role);
  const { action, reason } = req.body;
  const steps = {
    request: {
      buyer: true,
      from: { $exists: false },
      to: 'requested',
      note: 'Buyer requested a refund.',
    },
    approve: {
      buyer: false,
      from: 'requested',
      to: 'approved',
      note: 'Grower approved the refund.',
    },
    decline: {
      buyer: false,
      from: 'requested',
      to: 'declined',
      note: 'Grower declined the refund.',
    },
    received: {
      buyer: true,
      from: 'approved',
      to: 'received',
      note: 'Buyer confirmed receipt of the refund.',
    },
  };
  const step = steps[action];
  if (step.buyer !== buyer)
    return res.status(403).json({ message: 'Action unavailable for this account.' });
  const changes = { 'refund.status': step.to };
  if (action === 'request') {
    changes['refund.reason'] = reason;
    changes['refund.requestedAt'] = new Date();
  }
  try {
    const updated = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        [buyer ? 'buyerId' : 'farmerId']: req.user._id,
        status: 'delivered',
        paymentStatus: 'paid',
        ...(action === 'received' ? { paymentMethod: { $ne: payments.method } } : {}),
        'refund.status': step.from,
      },
      {
        $set: changes,
        $push: {
          timeline: {
            status: 'delivered',
            updatedBy: req.user.role,
            note: step.note,
            timestamp: new Date(),
          },
        },
      },
      { returnDocument: 'after' },
    );
    if (!updated)
      return res.status(409).json({ message: 'Refund unavailable. Refresh your orders.' });
    return res.json({ success: true, refund: (await payments.settle(updated)).refund });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  refundOrder,
  reviewOrder,
  createOrder,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
  getFarmerEarnings,
};
