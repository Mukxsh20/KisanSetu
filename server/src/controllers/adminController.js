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
      error: error.message,
    });
  }
};

// PATCH /api/admin/farmers/:id/verify
const verifyFarmer = async (req, res) => {
  try {
    const { id } = req.params;
    const { verified = true, note } = req.body;

    const farmer = await Farmer.findById(id);
    if (!farmer) {
      return res.status(404).json({ success: false, message: 'Farmer account not found' });
    }

    farmer.verified = Boolean(verified);
    if (farmer.farmerDetails) {
      farmer.farmerDetails.verifiedAt = verified ? new Date() : null;
      if (note) farmer.farmerDetails.kycDocumentNote = note;
    } else {
      farmer.farmerDetails = {
        verifiedAt: verified ? new Date() : null,
        kycDocumentNote: note || '',
      };
    }

    await farmer.save();

    return res.status(200).json({
      success: true,
      message: verified ? `Farmer '${farmer.name}' verified successfully!` : `Farmer verification revoked.`,
      farmer: farmer.toSafeObject(),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error updating farmer verification status',
      error: error.message,
    });
  }
};

// GET /api/admin/flagged-listings
const getFlaggedListings = async (req, res) => {
  try {
    const flaggedListings = await Listing.find({ flagged: true })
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
      error: error.message,
    });
  }
};

// PATCH /api/admin/listings/:id/unflag
const unflagListing = async (req, res) => {
  try {
    const listing = await Listing.findByIdAndUpdate(
      req.params.id,
      { flagged: false, flagReason: 'Reviewed and approved by Admin' },
      { new: true }
    ).populate('farmerId', 'username name phone location verified');

    if (!listing) {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Listing flag cleared by admin',
      listing,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error clearing listing flag',
      error: error.message,
    });
  }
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
      Listing.countDocuments(),
      Listing.countDocuments({ status: 'available' }),
      Listing.countDocuments({ flagged: true }),
      Order.countDocuments(),
      Order.aggregate([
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
    console.error('Error fetching admin platform stats:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to compute platform statistics',
      error: error.message,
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
