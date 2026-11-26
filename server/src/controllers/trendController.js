const PriceHistory = require('../models/PriceHistory');
const Listing = require('../models/Listing');
const { getDistrictCropBenchmark, DEFAULT_CROP_BENCHMARKS } = require('../services/fairPriceService');

// GET /api/price-trends?crop=&district=
const getPriceTrends = async (req, res) => {
  try {
    const { crop = 'Wheat', district = 'Pune', months = 6 } = req.query;

    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - parseInt(months, 10));

    // Fetch price history for the crop and district
    let history = await PriceHistory.find({
      crop: { $regex: new RegExp(`^${crop}$`, 'i') },
      district: { $regex: new RegExp(`^${district}$`, 'i') },
      date: { $gte: startDate },
    })
      .sort({ date: 1 })
      .lean();

    // If no records found for this district, fallback to all districts for this crop
    if (history.length === 0) {
      history = await PriceHistory.find({
        crop: { $regex: new RegExp(`^${crop}$`, 'i') },
        date: { $gte: startDate },
      })
        .sort({ date: 1 })
        .limit(30)
        .lean();
    }

    // Format chart points
    const trendData = history.map((item) => ({
      date: new Date(item.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
      rawDate: item.date,
      avgPrice: item.avgPrice,
      minPrice: item.minPrice || Math.round(item.avgPrice * 0.9),
      maxPrice: item.maxPrice || Math.round(item.avgPrice * 1.15),
      source: item.source,
    }));

    // Current benchmark
    const currentBenchmark = await getDistrictCropBenchmark(crop, district);

    // Live active listings stats for this crop in district
    const liveListings = await Listing.find({
      crop: { $regex: new RegExp(`^${crop}$`, 'i') },
      'location.district': { $regex: new RegExp(`^${district}$`, 'i') },
      status: 'available',
    }).select('pricePerKg quantityKg');

    const livePrices = liveListings.map((l) => l.pricePerKg);
    const minLivePrice = livePrices.length ? Math.min(...livePrices) : currentBenchmark;
    const maxLivePrice = livePrices.length ? Math.max(...livePrices) : currentBenchmark;
    const avgLivePrice = livePrices.length
      ? Math.round((livePrices.reduce((a, b) => a + b, 0) / livePrices.length) * 10) / 10
      : currentBenchmark;

    return res.status(200).json({
      success: true,
      crop,
      district,
      benchmarkPrice: currentBenchmark,
      fairPriceFloor: Math.round(currentBenchmark * 0.7 * 10) / 10, // 30% below is distress floor
      recommendedFarmerPrice: Math.round(currentBenchmark * 0.95 * 10) / 10,
      liveMarketStats: {
        activeListingsCount: liveListings.length,
        minPrice: minLivePrice,
        maxPrice: maxLivePrice,
        avgPrice: avgLivePrice,
      },
      trends: trendData,
    });
  } catch (error) {
    console.error('Error fetching price trends:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch price trend data',
      error: error.message,
    });
  }
};

// GET /api/crops-districts
const getCropsAndDistricts = async (req, res) => {
  try {
    const crops = await Listing.distinct('crop');
    const categories = await Listing.distinct('category');
    const districts = await Listing.distinct('location.district');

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
      categories: categories.length ? categories : ['Grains', 'Vegetables', 'Fruits', 'Pulses', 'Spices', 'Oilseeds'],
      districts: combinedDistricts,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error fetching dropdown filters',
    });
  }
};

module.exports = {
  getPriceTrends,
  getCropsAndDistricts,
};
