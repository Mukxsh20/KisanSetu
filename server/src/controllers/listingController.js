const Listing = require('../models/Listing');
const Farmer = require('../models/Farmer');
const Order = require('../models/Order');
const { evaluateListingPrice, getDistrictCropBenchmark } = require('../services/fairPriceService');
const { DISTRICT_COORDS } = require('./authController');

// GET /api/listings
const getListings = async (req, res) => {
  try {
    const {
      crop,
      category,
      district,
      farmingType,
      minPrice,
      maxPrice,
      status = 'available',
      onlyVerified,
      near, // "lng,lat" or use separate lng,lat
      lng,
      lat,
      maxDistanceKm = 100,
      sort = 'newest',
      page = 1,
      limit = 12,
      search,
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    // Parse coordinates if near query provided
    let coords = null;
    if (near) {
      const parts = near.split(',').map((p) => parseFloat(p.trim()));
      if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        coords = parts; // [lng, lat]
      }
    } else if (lng !== undefined && lat !== undefined) {
      const parsedLng = parseFloat(lng);
      const parsedLat = parseFloat(lat);
      if (!isNaN(parsedLng) && !isNaN(parsedLat)) {
        coords = [parsedLng, parsedLat];
      }
    }

    // Build Match criteria
    const match = {};

    if (status !== 'all') {
      match.status = status;
    }

    if (crop) {
      match.crop = { $regex: new RegExp(crop.trim(), 'i') };
    }

    if (category) {
      match.category = category;
    }

    if (district) {
      match['location.district'] = { $regex: new RegExp(district.trim(), 'i') };
    }

    if (farmingType) {
      match.farmingType = farmingType;
    }

    if (minPrice || maxPrice) {
      match.pricePerKg = {};
      if (minPrice) match.pricePerKg.$gte = parseFloat(minPrice);
      if (maxPrice) match.pricePerKg.$lte = parseFloat(maxPrice);
    }

    if (search) {
      const searchRegex = new RegExp(search.trim(), 'i');
      match.$or = [
        { crop: searchRegex },
        { variety: searchRegex },
        { description: searchRegex },
        { 'location.district': searchRegex },
        { 'location.village': searchRegex },
      ];
    }

    // Sort definition
    let sortObj = { createdAt: -1 };
    if (sort === 'price_asc') sortObj = { pricePerKg: 1 };
    if (sort === 'price_desc') sortObj = { pricePerKg: -1 };
    if (sort === 'newest') sortObj = { createdAt: -1 };

    // Case 1: Proximity / Geospatial search with $geoNear
    if (coords) {
      const maxDistanceMeters = parseFloat(maxDistanceKm) * 1000;

      const pipeline = [
        {
          $geoNear: {
            near: {
              type: 'Point',
              coordinates: coords,
            },
            distanceField: 'distanceMeters',
            maxDistance: maxDistanceMeters,
            spherical: true,
            query: match,
          },
        },
        {
          $addFields: {
            distanceKm: {
              $round: [{ $divide: ['$distanceMeters', 1000] }, 1],
            },
          },
        },
        {
          $lookup: {
            from: 'farmers',
            localField: 'farmerId',
            foreignField: '_id',
            as: 'farmer',
          },
        },
        { $unwind: '$farmer' },
      ];

      if (onlyVerified === 'true') {
        pipeline.push({ $match: { 'farmer.verified': true } });
      }

      // Projection for safe farmer info
      pipeline.push({
        $project: {
          crop: 1,
          variety: 1,
          category: 1,
          quantityKg: 1,
          initialQuantityKg: 1,
          pricePerKg: 1,
          harvestDate: 1,
          images: 1,
          description: 1,
          farmingType: 1,
          location: 1,
          status: 1,
          flagged: 1,
          flagReason: 1,
          districtBenchmarkPrice: 1,
          createdAt: 1,
          distanceKm: 1,
          distanceMeters: 1,
          farmerId: {
            _id: '$farmer._id',
            username: '$farmer.username',
            name: '$farmer.name',
            phone: '$farmer.phone',
            location: '$farmer.location',
            verified: '$farmer.verified',
            farmerDetails: '$farmer.farmerDetails',
          },
        },
      });

      // Add sorting if not by distance (geoNear defaults to distance ascending)
      if (sort !== 'distance') {
        pipeline.push({ $sort: sortObj });
      }

      // Add Facet for pagination
      pipeline.push({
        $facet: {
          metadata: [{ $count: 'total' }],
          data: [{ $skip: skip }, { $limit: limitNum }],
        },
      });

      const [result] = await Listing.aggregate(pipeline);
      const totalCount = result?.metadata[0]?.total || 0;
      const listings = result?.data || [];

      return res.status(200).json({
        success: true,
        count: listings.length,
        totalCount,
        totalPages: Math.ceil(totalCount / limitNum) || 1,
        currentPage: pageNum,
        limit: limitNum,
        searchCoords: coords,
        maxDistanceKm: parseFloat(maxDistanceKm),
        listings,
      });
    }

    // Case 2: Standard non-geo query with pagination
    let query = Listing.find(match).populate(
      'farmerId',
      'username name phone location verified farmerDetails'
    );

    if (onlyVerified === 'true') {
      const verifiedFarmers = await Farmer.find({ verified: true }).select('_id');
      const verifiedIds = verifiedFarmers.map((f) => f._id);
      query = query.where('farmerId').in(verifiedIds);
    }

    const totalCount = await Listing.countDocuments(match);
    const listings = await query.sort(sortObj).skip(skip).limit(limitNum).lean();

    return res.status(200).json({
      success: true,
      count: listings.length,
      totalCount,
      totalPages: Math.ceil(totalCount / limitNum) || 1,
      currentPage: pageNum,
      limit: limitNum,
      listings,
    });
  } catch (error) {
    console.error('Error fetching listings:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve produce listings',
      error: error.message,
    });
  }
};

// GET /api/listings/:id
const getListingById = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id).populate(
      'farmerId',
      'username name phone location verified farmerDetails createdAt'
    );

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Produce listing not found',
      });
    }

    // Also fetch district benchmark for real-time comparative context
    const benchmarkPrice = await getDistrictCropBenchmark(
      listing.crop,
      listing.location?.district || 'Pune'
    );

    return res.status(200).json({
      success: true,
      listing,
      benchmarkPrice,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error fetching listing details',
      error: error.message,
    });
  }
};

// POST /api/listings (Farmer only)
const createListing = async (req, res) => {
  try {
    const farmer = req.user;
    const {
      crop,
      variety,
      category,
      quantityKg,
      pricePerKg,
      harvestDate,
      farmingType,
      description,
      village,
      district,
      state,
      lng,
      lat,
    } = req.body;

    // Determine location coordinates
    let coords = farmer.location?.geo?.coordinates || [73.8567, 18.5204];
    if (lng !== undefined && lat !== undefined) {
      coords = [parseFloat(lng), parseFloat(lat)];
    } else if (district && DISTRICT_COORDS[district]) {
      coords = DISTRICT_COORDS[district];
    }

    const listingDistrict = district || farmer.location?.district || 'Pune';
    const listingState = state || farmer.location?.state || 'Maharashtra';
    const listingVillage = village || farmer.location?.village || '';

    // Handle uploaded images
    let images = [];
    if (req.files && req.files.length > 0) {
      images = req.files.map((file) => `/uploads/${file.filename}`);
    } else if (req.body.images) {
      images = Array.isArray(req.body.images) ? req.body.images : [req.body.images];
    }

    // Fallback produce image if none uploaded
    if (images.length === 0) {
      images = [`https://images.unsplash.com/photo-1597362925123-77861d3fbac7?w=600&auto=format&fit=crop&q=80`];
    }

    // Fair-Price Anomaly Evaluation (Distress sale detector)
    const priceEval = await evaluateListingPrice(crop, listingDistrict, parseFloat(pricePerKg));

    const listing = await Listing.create({
      farmerId: farmer._id,
      crop,
      variety: variety || 'Standard',
      category: category || 'Vegetables',
      quantityKg: parseFloat(quantityKg),
      initialQuantityKg: parseFloat(quantityKg),
      pricePerKg: parseFloat(pricePerKg),
      harvestDate: new Date(harvestDate),
      images,
      description: description || '',
      farmingType: farmingType || 'Conventional',
      location: {
        village: listingVillage,
        district: listingDistrict,
        state: listingState,
        geo: {
          type: 'Point',
          coordinates: coords,
        },
      },
      flagged: priceEval.flagged,
      flagReason: priceEval.flagReason,
      districtBenchmarkPrice: priceEval.benchmarkPrice,
      status: 'available',
    });

    const populatedListing = await Listing.findById(listing._id).populate(
      'farmerId',
      'username name phone location verified farmerDetails'
    );

    return res.status(201).json({
      success: true,
      message: priceEval.flagged
        ? 'Listing created! Note: Price was flagged as lower than district average.'
        : 'Listing created successfully and is now active for buyers!',
      listing: populatedListing,
      fairPriceAlert: priceEval.flagged
        ? {
            flagged: true,
            reason: priceEval.flagReason,
            benchmarkPrice: priceEval.benchmarkPrice,
          }
        : null,
    });
  } catch (error) {
    console.error('Error creating listing:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create listing',
      error: error.message,
    });
  }
};

// PUT /api/listings/:id (Farmer only, owner check)
const updateListing = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);

    if (!listing) {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }

    // Owner check (or admin)
    if (listing.farmerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this listing.',
      });
    }

    const {
      crop,
      variety,
      category,
      quantityKg,
      pricePerKg,
      harvestDate,
      farmingType,
      description,
      status,
      village,
      district,
      state,
      lng,
      lat,
    } = req.body;

    if (crop) listing.crop = crop;
    if (variety) listing.variety = variety;
    if (category) listing.category = category;
    if (quantityKg !== undefined) listing.quantityKg = parseFloat(quantityKg);
    if (harvestDate) listing.harvestDate = new Date(harvestDate);
    if (farmingType) listing.farmingType = farmingType;
    if (description !== undefined) listing.description = description;
    if (status) listing.status = status;

    if (village !== undefined) listing.location.village = village;
    if (district) listing.location.district = district;
    if (state) listing.location.state = state;
    if (lng !== undefined && lat !== undefined) {
      listing.location.geo = {
        type: 'Point',
        coordinates: [parseFloat(lng), parseFloat(lat)],
      };
    }

    // Handle new uploaded files
    if (req.files && req.files.length > 0) {
      const newImages = req.files.map((file) => `/uploads/${file.filename}`);
      listing.images = [...listing.images, ...newImages];
    }

    // If price changed, re-evaluate fair pricing anomaly
    if (pricePerKg !== undefined) {
      listing.pricePerKg = parseFloat(pricePerKg);
      const priceEval = await evaluateListingPrice(
        listing.crop,
        listing.location.district,
        listing.pricePerKg
      );
      listing.flagged = priceEval.flagged;
      listing.flagReason = priceEval.flagReason;
      listing.districtBenchmarkPrice = priceEval.benchmarkPrice;
    }

    await listing.save();

    return res.status(200).json({
      success: true,
      message: 'Listing updated successfully',
      listing,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update listing',
      error: error.message,
    });
  }
};

// DELETE /api/listings/:id (Farmer only, owner check)
const deleteListing = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);

    if (!listing) {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }

    if (listing.farmerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this listing.',
      });
    }

    await Listing.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Listing deleted successfully',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to delete listing',
      error: error.message,
    });
  }
};

// GET /api/listings/farmer/mine (Farmer only)
const getMyListings = async (req, res) => {
  try {
    const listings = await Listing.find({ farmerId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    // Attach count of active orders for each listing
    const listingIds = listings.map((l) => l._id);
    const orderCounts = await Order.aggregate([
      { $match: { listingId: { $in: listingIds } } },
      { $group: { _id: '$listingId', totalOrders: { $sum: 1 }, pendingOrders: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } } } },
    ]);

    const countMap = {};
    orderCounts.forEach((c) => {
      countMap[c._id.toString()] = c;
    });

    const enrichedListings = listings.map((l) => ({
      ...l,
      orderStats: countMap[l._id.toString()] || { totalOrders: 0, pendingOrders: 0 },
    }));

    return res.status(200).json({
      success: true,
      count: enrichedListings.length,
      listings: enrichedListings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch your listings',
      error: error.message,
    });
  }
};

module.exports = {
  getListings,
  getListingById,
  createListing,
  updateListing,
  deleteListing,
  getMyListings,
};
