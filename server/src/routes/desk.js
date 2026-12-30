const router = require('express').Router();
const { z } = require('zod');
const { authenticate, authorize, Session } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { Audit, record } = require('../models/Audit');
const Farmer = require('../models/Farmer');
const Consumer = require('../models/Consumer');
const Listing = require('../models/Listing');
const Order = require('../models/Order');
const literal = require('../utils/search');
const note = z.string().trim().min(3).max(500);
const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
function conflict() {
  throw Object.assign(new Error('Record changed'), { status: 409 });
}
router.use(authenticate);
router.param('id', (req, res, next, id) =>
  /^[a-f0-9]{24}$/i.test(id) ? next() : res.sendStatus(400),
);

router.post(
  '/orders/:id/dispute',
  authorize('farmer', 'buyer'),
  validate(z.object({ reason: note })),
  asyncRoute(async (req, res) => {
    const role = req.user.role === 'farmer' ? 'farmer' : 'buyer';
    const order = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        [role + 'Id']: req.user._id,
        paymentMethod: { $ne: 'Demo checkout' },
        'dispute.status': { $exists: false },
      },
      {
        $set: {
          dispute: {
            reason: req.body.reason,
            status: 'open',
            openedBy: role,
            openedAt: new Date(),
          },
        },
      },
    );
    if (!order)
      return res.status(409).json({ message: 'This order is unavailable or already has a case.' });
    res.json({ success: true });
  }),
);

router.use(authorize('admin', 'farmer'));
// Only the seller's own orders enter the farmer report, including all aggregates.
router.get(
  '/report',
  asyncRoute(async (req, res) => {
    const dates = z
      .object({ from: z.string().date().optional(), to: z.string().date().optional() })
      .safeParse(req.query);
    if (!dates.success) return res.status(400).json({ message: 'Invalid date range.' });
    const { from, to } = dates.data;
    if (from && to && from > to)
      return res.status(400).json({ message: 'Start date must precede end date.' });
    const filter = req.user.role === 'admin' ? {} : { farmerId: req.user._id };
    filter.paymentMethod = { $ne: 'Demo checkout' };
    const midnight = (d) => new Date(d + 'T00:00:00+05:30');
    if (from || to)
      filter.createdAt = {
        ...(from && { $gte: midnight(from) }),
        ...(to && { $lt: new Date(+midnight(to) + 86400000) }),
      };
    const orders = await Order.find(filter)
      .select(
        'createdAt origin paidAt status paymentStatus paymentMethod totalAmount deliveryFee quantityKg crop listingId deliveryAddress.district deliveryAddress.state review refund.status timeline',
      )
      .populate('listingId', 'crop')
      .sort({ createdAt: -1 })
      .lean();
    const rows = orders.map((o) => ({
      id: o._id,
      created: o.createdAt,
      crop: o.crop || o.listingId?.crop || 'Produce',
      district: o.deliveryAddress?.district || 'Unknown',
      state: o.deliveryAddress?.state || 'Unknown',
      kg: o.quantityKg,
      origin: o.origin,
      value: o.totalAmount,
      delivery: o.deliveryFee ?? null,
      status: o.status,
      payment: o.paymentStatus,
      method: o.paymentMethod,
      refund: o.refund?.status || '',
      paidAt:
        o.paidAt ||
        (o.paymentStatus === 'paid' &&
          o.timeline?.findLast(
            (e) => e.status === 'delivered' && e.note === 'Payment receipt confirmed.',
          )?.timestamp) ||
        null,
      rating: o.review?.rating,
      comment: o.review?.comment,
    }));
    res.json({ rows });
  }),
);

router.use(authorize('admin'));
router.get(
  '/queue/:kind',
  asyncRoute(async (req, res) => {
    const { kind } = req.params;
    const { state, q } = req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const models = {
      farmers: Farmer,
      buyers: Consumer,
      listings: Listing,
      orders: Order,
      disputes: Order,
      audit: Audit,
    };
    if (!Object.hasOwn(models, kind)) return res.sendStatus(404);
    const Model = models[kind],
      filter = {};
    let fields = '',
      search = [],
      sort = { createdAt: -1, _id: -1 };
    if (Model === Farmer || Model === Consumer) {
      fields =
        'name username phone role verified suspended location.district location.state farmerDetails verificationNote createdAt';
      search = ['username', 'name', 'phone', 'location.district'];
      if (Model === Farmer) filter.demo = { $ne: true };
      if (state === 'pending') filter.verified = false;
      if (state === 'verified') filter.verified = true;
      if (state === 'suspended') filter.suspended = true;
    } else if (Model === Listing) {
      filter.demo = { $ne: true };
      fields =
        'crop variety hidden paused flagged flagReason pricePerKg districtBenchmarkPrice quantityKg farmerId availableFrom location.district status +moderationNote';
      filter.archived = { $ne: true };
      if (['flagged', 'hidden', 'paused'].includes(state)) filter[state] = true;
      search = ['crop', 'variety', 'location.district'];
    } else if (Model === Order) {
      filter.paymentMethod = { $ne: 'Demo checkout' };
      fields =
        'crop listingId buyerId farmerId quantityKg totalAmount deliveryFee deliveryAddress.district paymentStatus paymentMethod gatewayOrder gatewayPayment gatewayRefund status refund dispute createdAt';
      search = ['crop', 'deliveryAddress.district', 'dispute.reason'];
      if (kind === 'disputes') {
        filter['dispute.status'] =
          state === 'open' || state === 'resolved' ? state : { $exists: true };
        sort = { 'dispute.openedAt': -1, _id: -1 };
      } else if (state === 'outstanding')
        Object.assign(filter, { status: 'delivered', paymentStatus: 'pending' });
      else if (state === 'refunds') filter['refund.status'] = { $exists: true };
      else if (state === 'paid') filter.paymentStatus = 'paid';
      else if (state === 'active') filter.status = { $in: ['pending', 'confirmed', 'in_transit'] };
    } else search = ['actor', 'target', 'action', 'reason'];
    if (typeof q === 'string' && q.trim()) {
      filter.$or = search.map((field) => ({ [field]: literal(q) }));
      if (/^[a-f0-9]{24}$/i.test(q)) filter.$or.push({ [Model === Audit ? 'targetId' : '_id']: q });
    }
    const query = Model.find(filter)
      .select(fields)
      .sort(sort)
      .skip((page - 1) * 20)
      .limit(20);
    if (Model === Order) query.populate('listingId', 'crop').populate('buyerId', 'name');
    if (Model === Listing || Model === Order) query.populate('farmerId', 'name');
    const [rows, total] = await Promise.all([query.lean(), Model.countDocuments(filter)]);
    res.json({ rows, total, pages: Math.ceil(total / 20) });
  }),
);

const command = z.object({
  action: z.enum([
    'verify',
    'revoke',
    'hide',
    'publish',
    'clear',
    'suspend',
    'restore',
    'resolve',
    'paid',
  ]),
  reason: note,
});
async function decide(req, res) {
  const { action, reason } = req.body,
    { kind, id } = req.params;
  const Model = { farmers: Farmer, buyers: Consumer, listings: Listing, orders: Order }[kind];
  const filter = { _id: id },
    values = {},
    changes = { $set: values };
  if ((Model === Farmer || Model === Consumer) && ['suspend', 'restore'].includes(action)) {
    filter.suspended = action === 'suspend' ? { $ne: true } : true;
    values.suspended = action === 'suspend';
  } else if (Model === Farmer && ['verify', 'revoke'].includes(action)) {
    filter.demo = { $ne: true };
    filter.verified = action === 'revoke';
    values.verified = action === 'verify';
    values['farmerDetails.verifiedAt'] = values.verified ? new Date() : null;
    values.verificationNote = reason;
  } else if (Model === Listing && ['hide', 'publish', 'clear'].includes(action)) {
    filter.archived = { $ne: true };
    changes.$inc = { __v: 1 };
    if (action === 'clear') {
      filter.flagged = true;
      values.flagged = false;
      values.flagReason = 'Reviewed by administrator';
    } else {
      filter.hidden = action === 'hide' ? { $ne: true } : true;
      values.hidden = action === 'hide';
    }
    if (action !== 'clear') values.moderationNote = reason;
  } else if (Model === Order && action === 'resolve') {
    filter['dispute.status'] = 'open';
    values['dispute.status'] = 'resolved';
    values['dispute.resolution'] = reason;
    values['dispute.resolvedAt'] = new Date();
  } else if (Model === Order && action === 'paid') {
    Object.assign(filter, { status: 'delivered', paymentStatus: 'pending' });
    filter.paymentMethod = { $nin: ['Razorpay', 'Demo checkout'] };
    values.paymentStatus = 'paid';
    values.paidAt = new Date();
    changes.$push = {
      timeline: {
        status: 'delivered',
        updatedBy: 'admin',
        note: 'Payment receipt confirmed.',
        timestamp: new Date(),
      },
    };
  } else return res.status(400).json({ message: 'Action not available for this record.' });
  try {
    const row = await Model.db.transaction(async (session) => {
      const updated = await Model.findOneAndUpdate(filter, changes, {
        session,
        returnDocument: 'after',
        runValidators: true,
      }).select('-passwordHash');
      if (!updated) conflict();
      if (action === 'suspend') await Session.deleteMany({ userId: updated._id }, { session });
      await record(session, req.user, action, kind, updated._id, reason);
      return updated;
    });
    res.json({
      success: true,
      message: 'Decision recorded.',
      farmer: Model === Farmer ? row : undefined,
      listing: Model === Listing ? row : undefined,
    });
  } catch (error) {
    if (error.status === 409)
      return res
        .status(409)
        .json({ message: 'Record changed. Refresh to review its current status.' });
    throw error;
  }
}
router.patch('/:kind/:id', validate(command), asyncRoute(decide));
module.exports = router;
module.exports.decide = asyncRoute(decide);
