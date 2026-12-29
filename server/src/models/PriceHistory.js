const mongoose = require('mongoose');

const PriceHistorySchema = new mongoose.Schema(
  {
    crop: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    district: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    state: {
      type: String,
      default: 'Maharashtra',
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    avgPrice: {
      type: Number,
      required: true,
    },
    minPrice: {
      type: Number,
    },
    maxPrice: {
      type: Number,
    },
    marketKey: String,
    feedKey: { type: String, unique: true, sparse: true },
    fetchedAt: Date,
    observations: Number,
    markets: [String],
    modalPrices: { type: [Number], default: undefined, select: false },
    source: {
      type: String,
      enum: ['manual', 'computed', 'mandi_api'],
      default: 'computed',
    },
  },
  {
    timestamps: true,
  },
);

PriceHistorySchema.index({ source: 1, state: 1, district: 1, date: -1 });
PriceHistorySchema.index({ marketKey: 1, date: -1 });
PriceHistorySchema.index({ crop: 1, district: 1, date: -1 });

module.exports = mongoose.model('PriceHistory', PriceHistorySchema);
