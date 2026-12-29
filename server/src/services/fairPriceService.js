const literalSearch = require('../utils/search');
const PriceHistory = require('../models/PriceHistory');

// Default fallback prices per kg for common Indian crops if history is sparse
const DEFAULT_CROP_BENCHMARKS = {
  Wheat: 32,
  'Basmati Rice': 78,
  Rice: 42,
  Tomato: 35,
  Potato: 26,
  Onion: 34,
  Mustard: 58,
  Soybean: 48,
  Cotton: 72,
  Cardamom: 1800,
  Apple: 130,
  Mango: 120,
  Sugarcane: 4,
  Garlic: 140,
  Ginger: 110,
  Chilli: 150,
  Turmeric: 125,
  default: 50,
};

/**
 * Get district benchmark price using moving average of recent PriceHistory entries
 */
async function getDistrictCropBenchmark(crop, district, state) {
  try {
    const official = await PriceHistory.findOne({
      ...(state ? { marketKey: require('./marketPrices').key(state, district, crop) } : {}),
      source: 'mandi_api',
      ...(state ? { state: literalSearch(state, true) } : {}),
      feedKey: { $exists: true },
      crop: literalSearch(crop, true),
      district: literalSearch(district, true),
      date: { $gte: new Date(Date.now() - 7 * 86400000) },
    })
      .sort({ date: -1 })
      .lean();
    if (official) return official.avgPrice;
    const recentDistrictData = await PriceHistory.find({
      source: { $ne: 'mandi_api' },
      crop: { $regex: literalSearch(crop, true) },
      district: { $regex: literalSearch(district, true) },
    })
      .sort({ date: -1 })
      .limit(30);

    if (recentDistrictData.length > 0) {
      const sum = recentDistrictData.reduce((acc, item) => acc + item.avgPrice, 0);
      return Math.round((sum / recentDistrictData.length) * 100) / 100;
    }

    // 2. If no district data, try statewide/nationwide average for this crop
    const recentCropData = await PriceHistory.find({
      source: { $ne: 'mandi_api' },
      crop: { $regex: literalSearch(crop, true) },
    })
      .sort({ date: -1 })
      .limit(30);

    if (recentCropData.length > 0) {
      const sum = recentCropData.reduce((acc, item) => acc + item.avgPrice, 0);
      return Math.round((sum / recentCropData.length) * 100) / 100;
    }

    // 3. Fallback to hardcoded agricultural baseline
    return Object.hasOwn(DEFAULT_CROP_BENCHMARKS, crop)
      ? DEFAULT_CROP_BENCHMARKS[crop]
      : DEFAULT_CROP_BENCHMARKS.default;
  } catch (err) {
    console.error('Error computing district benchmark:', err.name, err.code);
    return Object.hasOwn(DEFAULT_CROP_BENCHMARKS, crop)
      ? DEFAULT_CROP_BENCHMARKS[crop]
      : DEFAULT_CROP_BENCHMARKS.default;
  }
}

/**
 * Evaluates whether a listing's price is a statistical outlier / distress sale
 * Flags if price is > 30% below district benchmark
 */
async function evaluateListingPrice(crop, district, pricePerKg, state) {
  const benchmarkPrice = await getDistrictCropBenchmark(crop, district, state);
  const price = Number(pricePerKg);

  // Calculate percentage divergence
  const difference = benchmarkPrice - price;
  const discountPct = (difference / benchmarkPrice) * 100;

  // If price is more than 30% lower than benchmark -> Flag as distress sale
  if (discountPct >= 30) {
    return {
      flagged: true,
      flagReason: `Potential distress sale / price exploitation: Listed at ₹${price}/kg which is ${discountPct.toFixed(
        1,
      )}% below the ${district} district benchmark of ₹${benchmarkPrice}/kg.`,
      benchmarkPrice,
      discountPct: Math.round(discountPct * 10) / 10,
    };
  }

  // Listing is within fair market limits
  return {
    flagged: false,
    flagReason: '',
    benchmarkPrice,
    discountPct: Math.round(discountPct * 10) / 10,
  };
}

module.exports = {
  getDistrictCropBenchmark,
  evaluateListingPrice,
  DEFAULT_CROP_BENCHMARKS,
};
