const visible = require('../services/availability');
const literalSearch = require('../utils/search');
const { saveListing } = require('../middleware/upload');
const Listing = require('../models/Listing');
const Farmer = require('../models/Farmer');
const Order = require('../models/Order');
const { evaluateListingPrice, getDistrictCropBenchmark } = require('../services/fairPriceService');
const cities = require('../../../client/src/cities.json');
function districtPoint(state, district) {
  return (
    cities.find((c) => c.state === state && c.name === district)?.point ||
    cities.find((c) => c.state === state && c.district === district)?.point
  );
}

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
    const match = await visible();

    if (req.query.harvestMonth) {
      const month = req.query.harvestMonth;
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
        return res.status(400).json({ message: 'Invalid harvest month' });
      }
      const first = new Date(month + '-01T00:00:00Z');
      const next = new Date(first);
      next.setUTCMonth(next.getUTCMonth() + 1);
      match.harvestDate = { $gte: first, $lt: next };
    }
    if (req.query.farmer) {
      if (!/^[a-f0-9]{24}$/i.test(req.query.farmer))
        return res.status(400).json({ message: 'Invalid grower' });
      match.farmerId = new Farmer.base.Types.ObjectId(req.query.farmer);
    }
    if (status !== 'all') {
      match.status = status;
    }

    if (crop) {
      match.crop = { $regex: literalSearch(crop) };
    }

    if (category) {
      match.category = category;
    }

    if (district) {
      match['location.district'] = { $regex: literalSearch(district) };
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
      const searchRegex = literalSearch(search);
      match.$or = [
        { crop: searchRegex },
        { variety: searchRegex },
        { description: searchRegex },
        { 'location.district': searchRegex },
        { 'location.village': searchRegex },
      ];
    }

    // Sort definition
    let sortObj = { createdAt: -1, _id: -1 };
    if (sort === 'harvest') sortObj = { harvestDate: -1, _id: -1 };
    if (sort === 'price_asc') sortObj = { pricePerKg: 1, _id: 1 };
    if (sort === 'price_desc') sortObj = { pricePerKg: -1, _id: -1 };
    if (sort === 'newest') sortObj = { createdAt: -1, _id: -1 };

    const deliverySort = [
      { $set: { deliveryRank: { $ifNull: ['$deliveryDays', 999] } } },
      { $sort: { deliveryRank: 1, ...(coords ? { distanceMeters: 1 } : {}), _id: 1 } },
      { $unset: 'deliveryRank' },
    ];
    // Case 1: Proximity / Geospatial search with $geoNear
    if (coords) {
      const maxDistanceMeters = Number(maxDistanceKm) * 1000;
      if (
        !Number.isFinite(maxDistanceMeters) ||
        maxDistanceMeters <= 0 ||
        maxDistanceMeters > 5000000 ||
        Math.abs(coords[0]) > 180 ||
        Math.abs(coords[1]) > 90
      )
        return res.status(400).json({ message: 'Invalid search area' });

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
          deliveryDays: 1,
          demo: 1,
          deliveryFee: 1,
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
            location: { district: '$farmer.location.district', state: '$farmer.location.state' },
            verified: '$farmer.verified',
            farmerDetails: {
              farmingType: '$farmer.farmerDetails.farmingType',
              primaryCrops: '$farmer.farmerDetails.primaryCrops',
            },
          },
        },
      });

      // Add sorting if not by distance (geoNear defaults to distance ascending)
      if (sort === 'delivery') pipeline.push(...deliverySort);
      else if (sort !== 'distance') {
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
      'username name location.district location.state verified farmerDetails.farmingType farmerDetails.primaryCrops',
    );

    if (onlyVerified === 'true') {
      const verifiedFarmers = await Farmer.find({
        verified: true,
        ...(match.farmerId && { _id: match.farmerId }),
      }).select('_id');
      const verifiedIds = verifiedFarmers.map((f) => f._id);
      query = query.where('farmerId').in(verifiedIds);
    }

    const [totalCount, listings] = await Promise.all([
      Listing.countDocuments(query.getFilter()),
      sort === 'delivery'
        ? Listing.aggregate([
            { $match: query.cast(Listing) },
            ...deliverySort,
            { $skip: skip },
            { $limit: limitNum },
            { $project: { _id: 1 } },
          ]).then(async (ids) => {
            const docs = await query
              .where('_id')
              .in(ids.map((x) => x._id))
              .lean();
            const byId = new Map(docs.map((d) => [String(d._id), d]));
            return ids.map((x) => byId.get(String(x._id))).filter(Boolean);
          })
        : query.sort(sortObj).skip(skip).limit(limitNum).lean(),
    ]);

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
    console.error('Error fetching listings:', error.name, error.code);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve produce listings',
    });
  }
};

// GET /api/listings/:id
const getListingById = async (req, res) => {
  try {
    const listing = await Listing.findOne({ _id: req.params.id, ...(await visible()) }).populate(
      'farmerId',
      'username name location.district location.state verified farmerDetails.farmingType farmerDetails.primaryCrops createdAt',
    );

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Produce listing not found',
      });
    }

    const [[growerRating], benchmarkPrice, reviews] = await Promise.all([
      Order.aggregate([
        {
          $match: {
            farmerId: listing.farmerId?._id,
            status: 'delivered',
            'review.rating': { $exists: true },
          },
        },
        { $group: { _id: null, average: { $avg: '$review.rating' }, count: { $sum: 1 } } },
      ]),
      // Also fetch district benchmark for real-time comparative context
      getDistrictCropBenchmark(
        listing.crop,
        listing.location?.district || 'Pune',
        listing.location?.state,
      ),

      Order.find({
        listingId: listing._id,
        status: 'delivered',
        'review.rating': { $exists: true },
      })
        .select('review')
        .sort({ updatedAt: -1 })
        .limit(20)
        .lean(),
    ]);
    return res.status(200).json({
      success: true,
      listing: {
        ...listing.toObject(),
        growerRating,
        reviews,
      },
      benchmarkPrice,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error fetching listing details',
    });
  }
};

async function buildListing(farmer, input, files = []) {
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
  } = input;

  const listingDistrict = district || farmer.location?.district || 'Pune';
  const listingState = state || farmer.location?.state || 'Maharashtra';
  const coords =
    lng !== undefined && lat !== undefined
      ? [Number(lng), Number(lat)]
      : ((listingDistrict === farmer.location?.district && listingState === farmer.location?.state
          ? farmer.location?.geo?.coordinates
          : undefined) ?? districtPoint(listingState, listingDistrict));
  const listingVillage = village || farmer.location?.village || '';

  const images = files.map((image) => '/uploads/' + image._id);

  // Fair-Price Anomaly Evaluation (Distress sale detector)
  const priceEval = await evaluateListingPrice(
    crop,
    listingDistrict,
    parseFloat(pricePerKg),
    listingState,
  );

  return new Listing({
    availableFrom: input.availableFrom,
    lowStockKg: input.lowStockKg,
    farmerId: farmer._id,
    crop,
    variety: variety || 'Standard',
    category: category || 'Vegetables',
    quantityKg: parseFloat(quantityKg),
    initialQuantityKg: parseFloat(quantityKg),
    pricePerKg: parseFloat(pricePerKg),
    deliveryFee: input.deliveryFee,
    deliveryDays: input.deliveryDays,
    harvestDate: new Date(harvestDate),
    images,
    description: description || '',
    farmingType: farmingType || 'Conventional',
    location: {
      village: listingVillage,
      district: listingDistrict,
      state: listingState,
      geo: coords ? { type: 'Point', coordinates: coords } : undefined,
    },
    flagged: priceEval.flagged,
    flagReason: priceEval.flagReason,
    districtBenchmarkPrice: priceEval.benchmarkPrice,
    status: 'available',
  });
}

async function bulkListings(req, res, next) {
  try {
    const rows = [];
    for (const input of req.body.rows) rows.push(await buildListing(req.user, input));
    await Listing.db.transaction(async (session) => {
      await Listing.insertMany(rows, { session, ordered: true });
    });
    return res.status(201).json({ count: rows.length });
  } catch (error) {
    next(error);
  }
}

// POST /api/listings (Farmer only)
const createListing = async (req, res) => {
  try {
    const listing = await buildListing(req.user, req.body, req.images);
    const priceEval = {
      flagged: listing.flagged,
      flagReason: listing.flagReason,
      benchmarkPrice: listing.districtBenchmarkPrice,
    };
    await saveListing(listing, req.images, req.user);
    const populatedListing = await Listing.findById(listing._id).populate(
      'farmerId',
      'username name location.district location.state verified farmerDetails.farmingType farmerDetails.primaryCrops',
    );

    return res.status(201).json({
      success: true,
      message: priceEval.flagged
        ? 'Listing created! Note: Price was flagged as lower than district average.'
        : 'Listing saved successfully.',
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
    console.error('Error creating listing:', error.name, error.code);
    return res.status(500).json({
      success: false,
      message: 'Failed to create listing',
    });
  }
};

// PUT /api/listings/:id (Farmer only, owner check)
const updateListing = async (req, res) => {
  try {
    const listing = await Listing.findOne({ _id: req.params.id, archived: { $ne: true } });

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
      village,
      district,
      state,
      lng,
      lat,
    } = req.body;

    if (req.body.revision !== undefined && req.body.revision !== listing.__v) {
      return res
        .status(409)
        .json({ message: 'Stock or listing details changed. Refresh before editing.' });
    }
    for (const field of ['availableFrom', 'lowStockKg', 'paused']) {
      if (req.body[field] !== undefined) listing[field] = req.body[field];
    }
    if (crop) listing.crop = crop;
    if (variety) listing.variety = variety;
    if (category) listing.category = category;
    if (quantityKg !== undefined) listing.quantityKg = parseFloat(quantityKg);
    for (const key of ['deliveryFee', 'deliveryDays']) {
      if (req.body[key] !== undefined) listing[key] = req.body[key];
    }
    if (harvestDate) listing.harvestDate = new Date(harvestDate);
    if (farmingType) listing.farmingType = farmingType;
    if (description !== undefined) listing.description = description;
    if (quantityKg !== undefined) listing.status = quantityKg < 1 ? 'sold_out' : 'available';

    if (village !== undefined) listing.location.village = village;
    if (
      (district && district !== listing.location.district) ||
      (state && state !== listing.location.state)
    ) {
      const point = districtPoint(
        state || listing.location.state,
        district || listing.location.district,
      );
      listing.location.geo = point ? { type: 'Point', coordinates: point } : undefined;
    }
    if (district) listing.location.district = district;
    if (state) listing.location.state = state;
    if (lng !== undefined && lat !== undefined) {
      listing.location.geo = {
        type: 'Point',
        coordinates: [parseFloat(lng), parseFloat(lat)],
      };
    }

    if (listing.images.length + req.images.length > 5) {
      return res.status(400).json({ success: false, message: 'Maximum five images.' });
    }
    listing.images.push(...req.images.map((image) => '/uploads/' + image._id));

    // If price changed, re-evaluate fair pricing anomaly
    if (pricePerKg !== undefined) {
      listing.pricePerKg = parseFloat(pricePerKg);
      const priceEval = await evaluateListingPrice(
        listing.crop,
        listing.location.district,
        listing.pricePerKg,
        listing.location.state,
      );
      listing.flagged = priceEval.flagged;
      listing.flagReason = priceEval.flagReason;
      listing.districtBenchmarkPrice = priceEval.benchmarkPrice;
    }

    await saveListing(listing, req.images, req.user);

    return res.status(200).json({
      success: true,
      message: 'Listing updated successfully',
      listing,
    });
  } catch (error) {
    if (error.name === 'VersionError')
      return res
        .status(409)
        .json({ success: false, message: 'Listing changed. Refresh before retrying.' });
    return res.status(500).json({
      success: false,
      message: 'Failed to update listing',
    });
  }
};

// DELETE /api/listings/:id (Farmer only, owner check)
const deleteListing = async (req, res) => {
  try {
    const listing = await Listing.findOne({ _id: req.params.id, archived: { $ne: true } });

    if (!listing) {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }

    if (listing.farmerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this listing.',
      });
    }

    listing.archived = true;
    await saveListing(listing, [], req.user);

    return res.status(200).json({
      success: true,
      message: 'Listing deleted successfully',
    });
  } catch (error) {
    if (error.name === 'VersionError')
      return res
        .status(409)
        .json({ success: false, message: 'Listing changed. Refresh before retrying.' });
    return res.status(500).json({
      success: false,
      message: 'Failed to delete listing',
    });
  }
};

// GET /api/listings/farmer/mine (Farmer only)
const getMyListings = async (req, res) => {
  try {
    const listings = await Listing.find({ farmerId: req.user._id, archived: { $ne: true } })
      .select('+lowStockKg +moderationNote')
      .sort({ createdAt: -1 })
      .lean();

    // Attach count of active orders for each listing
    const listingIds = listings.map((l) => l._id);
    const orderCounts = await Order.aggregate([
      { $match: { listingId: { $in: listingIds } } },
      {
        $group: {
          _id: '$listingId',
          totalOrders: { $sum: 1 },
          pendingOrders: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
        },
      },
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
    });
  }
};

module.exports = {
  bulkListings,
  getListings,
  getListingById,
  createListing,
  updateListing,
  deleteListing,
  getMyListings,
};
