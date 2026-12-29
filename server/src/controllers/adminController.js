const Farmer = require('../models/Farmer');
const Consumer = require('../models/Consumer');
const Listing = require('../models/Listing');
const Order = require('../models/Order');

// GET /api/admin/farmers/pending
const getPendingFarmers = async (req, res) => {
  try {
    const farmers = await Farmer.find({ verified: false })
      .select('-passwordHash')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: farmers.length,
      farmers,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve pending farmers',
    });
  }
};

// PATCH /api/admin/farmers/:id/verify
const verifyFarmer = (req, res, next) => {
  const { verified, note } = req.body || {};
  if (typeof verified !== 'boolean' || (note !== undefined && typeof note !== 'string'))
    return res.status(400).json({ message: 'Invalid verification data.' });
  req.params.kind = 'farmers';
  req.body = {
    action: verified ? 'verify' : 'revoke',
    reason: note?.trim().slice(0, 500) || 'Farmer verification reviewed',
  };
  return require('../routes/desk').decide(req, res, next);
};

// GET /api/admin/flagged-listings
const getFlaggedListings = async (req, res) => {
  try {
    const flaggedListings = await Listing.find({ flagged: true, archived: { $ne: true } })
      .populate('farmerId', 'username name phone location verified')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: flaggedListings.length,
      listings: flaggedListings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error fetching flagged listings',
    });
  }
};

// PATCH /api/admin/listings/:id/unflag
const unflagListing = (req, res, next) => {
  req.params.kind = 'listings';
  req.body = { action: 'clear', reason: 'Reviewed by administrator' };
  return require('../routes/desk').decide(req, res, next);
};

// GET /api/admin/stats
const getPlatformStats = async (req, res) => {
  try {
    const [
      totalListings,
      activeListings,
      flaggedCount,
      totalOrders,
      orderStats,
      totalFarmers,
      verifiedFarmers,
      totalConsumers,
      topCrops,
    ] = await Promise.all([
      Listing.countDocuments({ archived: { $ne: true } }),
      Listing.countDocuments({
        ...(await require('../services/availability')()),
        status: 'available',
      }),
      Listing.countDocuments({ archived: { $ne: true }, flagged: true }),
      Order.countDocuments(),
      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' }, 'refund.status': { $ne: 'received' } } },
        {
          $group: {
            _id: null,
            totalGMV: { $sum: '$totalAmount' },
            avgOrderValue: { $avg: '$totalAmount' },
            completedOrders: {
              $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] },
            },
          },
        },
      ]),
      Farmer.countDocuments(),
      Farmer.countDocuments({ verified: true }),
      Consumer.countDocuments(),
      Listing.aggregate([
        { $match: { archived: { $ne: true } } },
        { $group: { _id: '$crop', count: { $sum: 1 }, totalQty: { $sum: '$quantityKg' } } },
        { $sort: { count: -1 } },
        { $limit: 6 },
      ]),
    ]);

    const gmv = orderStats[0]?.totalGMV || 0;
    const avgOrderValue = Math.round(orderStats[0]?.avgOrderValue || 0);
    const completedOrders = orderStats[0]?.completedOrders || 0;

    return res.status(200).json({
      success: true,
      stats: {
        totalListings,
        activeListings,
        flaggedListings: flaggedCount,
        totalOrders,
        completedOrders,
        totalGMV: gmv,
        avgOrderValue,
        totalFarmers,
        verifiedFarmers,
        pendingFarmers: totalFarmers - verifiedFarmers,
        totalBuyers: totalConsumers,
        totalConsumers,
        topCrops: topCrops.map((c) => ({
          crop: c._id,
          listingCount: c.count,
          totalVolumeKg: c.totalQty,
        })),
      },
    });
  } catch (error) {
    console.error('Error fetching admin platform stats:', error.name, error.code);
    return res.status(500).json({
      success: false,
      message: 'Failed to compute platform statistics',
    });
  }
};

module.exports = {
  getPendingFarmers,
  verifyFarmer,
  getFlaggedListings,
  unflagListing,
  getPlatformStats,
};
