const mongoose = require('mongoose');

const GeoSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point',
      required: true,
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
    },
  },
  { _id: false },
);

const ListingSchema = new mongoose.Schema(
  {
    demo: { type: Boolean, immutable: true },
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Farmer',
      required: [true, 'Farmer ID is required'],
      index: true,
    },
    crop: {
      type: String,
      required: [true, 'Crop name is required'],
      trim: true,
      index: true,
    },
    variety: {
      type: String,
      trim: true,
      default: 'Standard',
    },
    category: {
      type: String,
      enum: ['Grains', 'Vegetables', 'Fruits', 'Pulses', 'Spices', 'Oilseeds', 'Dairy & Other'],
      default: 'Vegetables',
    },
    quantityKg: {
      type: Number,
      required: [true, 'Quantity in kg is required'],
      min: 0,
    },
    initialQuantityKg: {
      type: Number,
      default: function () {
        return this.quantityKg;
      },
    },
    pricePerKg: {
      type: Number,
      required: [true, 'Price per kg is required'],
      min: [1, 'Price per kg must be at least 1'],
    },
    deliveryFee: { type: Number, min: 0 },
    deliveryDays: { type: Number, min: 1 },
    harvestDate: {
      type: Date,
      required: [true, 'Harvest date is required'],
    },
    images: {
      type: [String],
      default: [],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    farmingType: {
      type: String,
      enum: ['Organic', 'Natural', 'Conventional', 'Hydroponic'],
      default: 'Conventional',
    },
    location: {
      village: { type: String, default: '' },
      district: { type: String, required: true, default: 'Pune' },
      state: { type: String, default: 'Maharashtra' },
      geo: {
        type: GeoSchema,
        default: undefined,
      },
    },
    status: {
      type: String,
      enum: ['available', 'sold_out'],
      default: 'available',
      index: true,
    },
    availableFrom: Date,
    paused: { type: Boolean, default: false },
    hidden: { type: Boolean, default: false },
    moderationNote: { type: String, select: false },
    lowStockKg: { type: Number, default: 10, min: 0, select: false },
    archived: { type: Boolean, default: false },
    flagged: {
      type: Boolean,
      default: false,
      index: true,
    },
    flagReason: {
      type: String,
      default: '',
    },
    districtBenchmarkPrice: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
  },
);

// 2dsphere index for location-based search
ListingSchema.index({ 'location.geo': '2dsphere' });
ListingSchema.index({ crop: 'text', variety: 'text', description: 'text' });

ListingSchema.index({ status: 1, createdAt: -1, _id: -1 });
ListingSchema.index({ status: 1, harvestDate: -1, _id: -1 });
ListingSchema.index({ status: 1, pricePerKg: 1, _id: 1 });
ListingSchema.index({ farmerId: 1, createdAt: -1 });
module.exports = mongoose.model('Listing', ListingSchema);
