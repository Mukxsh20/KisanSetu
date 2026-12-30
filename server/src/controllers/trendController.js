const { describe, key } = require('../services/marketPrices');
const visible = require('../services/availability');
const literalSearch = require('../utils/search');
const PriceHistory = require('../models/PriceHistory');
const Listing = require('../models/Listing');
const { getDistrictCropBenchmark } = require('../services/fairPriceService');

// GET /api/price-trends?crop=&district=
const getPriceTrends = async (req, res) => {
  try {
    const { state = '', crop = 'Wheat', district = 'Pune', months = 6 } = req.query;

    if (
      typeof state !== 'string' ||
      typeof crop !== 'string' ||
      typeof district !== 'string' ||
      !/^([1-9]|1[0-2])$/.test(String(months))
    )
      return res.status(400).json({ message: 'Invalid market filters.' });
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - parseInt(months, 10));

    const loadHistory = async () => {
      const official = await PriceHistory.find({
        ...(state ? { marketKey: key(state, district, crop) } : {}),
        source: 'mandi_api',
        ...(state ? { state: literalSearch(state, true) } : {}),
        feedKey: { $exists: true },
        crop: literalSearch(crop, true),
        district: literalSearch(district, true),
        date: { $gte: startDate },
      })
        .sort({ date: 1 })
        .lean();
      const latest = official.at(-1);
      // Fetch price history for the crop and district
      let history = latest
        ? official
        : await PriceHistory.find({
            source: { $ne: 'mandi_api' },
            crop: { $regex: literalSearch(crop, true) },
            district: { $regex: literalSearch(district, true) },
            date: { $gte: startDate },
          })
            .sort({ date: 1 })
            .lean();

      // If no records found for this district, fallback to all districts for this crop
      const coverage = history.length ? district : 'All districts';
      if (history.length === 0) {
        history = await PriceHistory.find({
          source: { $ne: 'mandi_api' },
          crop: { $regex: literalSearch(crop, true) },
          date: { $gte: startDate },
        })
          .sort({ date: -1 })
          .limit(30)
          .lean();
        history.reverse();
      }

      return { history, latest, coverage };
    };
    const loadStats = async () =>
      Listing.aggregate([
        {
          $match: {
            crop: literalSearch(crop, true),
            'location.district': literalSearch(district, true),
            ...(state ? { 'location.state': literalSearch(state, true) } : {}),
            demo: { $ne: true },
            status: 'available',
            ...(await visible()),
          },
        },
        {
          $group: {
            _id: null,
            count: { $sum: 1 },
            min: { $min: '$pricePerKg' },
            max: { $max: '$pricePerKg' },
            average: { $avg: '$pricePerKg' },
          },
        },
      ]);
    const [{ history, latest, coverage }, currentBenchmark, [stats]] = await Promise.all([
      loadHistory(),
      getDistrictCropBenchmark(crop, district, state),
      loadStats(),
    ]);
    const dateFormat = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      month: 'short',
      day: 'numeric',
    });
    // Format chart points
    const trendData = history.map((item) => ({
      date: dateFormat.format(new Date(item.date)),
      rawDate: item.date,
      avgPrice: item.avgPrice,
      minPrice: item.minPrice || Math.round(item.avgPrice * 0.9),
      maxPrice: item.maxPrice || Math.round(item.avgPrice * 1.15),
      source: item.source,
    }));

    return res.status(200).json({
      success: true,
      crop,
      district,
      benchmarkPrice: currentBenchmark,
      fairPriceFloor: Math.round(currentBenchmark * 0.7 * 10) / 10, // 30% below is distress floor
      recommendedFarmerPrice: Math.round(currentBenchmark * 0.95 * 10) / 10,
      liveMarketStats: {
        activeListingsCount: stats?.count || 0,
        minPrice: stats?.min ?? null,
        maxPrice: stats?.max ?? null,
        avgPrice: stats ? Math.round(stats.average * 10) / 10 : null,
      },
      mandi: describe(latest),
      coverage,
      trends: trendData,
    });
  } catch (error) {
    console.error('Error fetching price trends:', error.name, error.code);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch price trend data',
    });
  }
};

// GET /api/crops-districts
const getCropsAndDistricts = async (req, res) => {
  try {
    const crops = await Listing.distinct('crop', await visible());
    const categories = await Listing.distinct('category', await visible());
    const districts = await Listing.distinct('location.district', await visible());

    // Combine with common Indian agricultural hubs
    const defaultDistricts = [
      'Pune',
      'Nashik',
      'Nagpur',
      'Karnal',
      'Varanasi',
      'Shimla',
      'Indore',
      'Guntur',
      'Wayanad',
      'Ahmedabad',
    ];
    const combinedDistricts = Array.from(new Set([...districts, ...defaultDistricts])).sort();

    const defaultCrops = [
      'Wheat',
      'Basmati Rice',
      'Tomato',
      'Potato',
      'Onion',
      'Mustard',
      'Soybean',
      'Cotton',
      'Cardamom',
      'Apple',
      'Mango',
    ];
    const combinedCrops = Array.from(new Set([...crops, ...defaultCrops])).sort();

    return res.status(200).json({
      success: true,
      crops: combinedCrops,
      categories: categories.length
        ? categories
        : ['Grains', 'Vegetables', 'Fruits', 'Pulses', 'Spices', 'Oilseeds'],
      districts: combinedDistricts,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error fetching dropdown filters',
    });
  }
};

const cities = require('../../../client/src/cities.json');
async function centres(req, res, next) {
  try {
    const rows = await PriceHistory.aggregate([
      {
        $match: {
          source: 'mandi_api',
          date: { $gte: new Date(Date.now() - 7 * 86400000) },
          marketKey: { $exists: true },
        },
      },
      {
        $group: {
          _id: { state: '$state', district: '$district', date: '$date' },
          lists: { $addToSet: { $ifNull: ['$markets', []] } },
        },
      },
      { $sort: { '_id.date': -1 } },
      {
        $group: {
          _id: { state: '$_id.state', district: '$_id.district' },
          lists: { $first: '$lists' },
          date: { $first: '$_id.date' },
        },
      },
    ]);
    res.json(
      rows.map((r) => ({ ...r._id, date: r.date, markets: [...new Set(r.lists.flat())].sort() })),
    );
  } catch (e) {
    next(e);
  }
}
async function board(req, res, next) {
  try {
    if (req.query.ids === undefined) {
      const centre = cities.find((c) => c.name === (req.query.city ?? 'Pune'));
      if (!centre) return res.status(400).json({ message: 'Unknown city' });
      const filter = {
        source: 'mandi_api',
        state: centre.state,
        district: centre.district,
        marketKey: { $exists: true },
      };
      const latest = await PriceHistory.findOne(filter).sort({ date: -1 }).select('date').lean();
      if (!latest) return res.json({ rows: [] });
      const rows = await PriceHistory.find({ ...filter, date: latest.date })
        .sort({ observations: -1, crop: 1 })
        .limit(200)
        .lean();
      return res.json({
        rows: rows.map((row) => ({
          crop: row.crop,
          state: row.state,
          district: row.district,
          markets: row.markets || [],
          min: row.minPrice,
          max: row.maxPrice,
          ...describe(row),
        })),
      });
    }
    const ids = String(req.query.ids || '').split(',');
    if (ids.length > 5 || ids.some((id) => !/^[a-f0-9]{24}$/.test(id))) return res.sendStatus(400);
    const docs = await Listing.find({ _id: { $in: ids }, ...(await visible()) })
      .select('crop location.state location.district')
      .lean();
    const market = (l) => key(l.location.state, l.location.district, l.crop);
    const quotes = await PriceHistory.aggregate([
      { $match: { marketKey: { $in: docs.map(market) }, source: 'mandi_api' } },
      { $sort: { marketKey: 1, date: -1 } },
      { $group: { _id: '$marketKey', latest: { $first: '$$ROOT' } } },
    ]);
    const prices = new Map(quotes.map((q) => [q._id, describe(q.latest)]));
    res
      .set('Cache-Control', 'private, max-age=60')
      .json(Object.fromEntries(docs.map((l) => [l._id, prices.get(market(l)) || null])));
  } catch (error) {
    next(error);
  }
}
module.exports = {
  centres,
  board,
  getPriceTrends,
  getCropsAndDistricts,
};
