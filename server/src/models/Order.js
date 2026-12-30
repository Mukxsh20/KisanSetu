const mongoose = require('mongoose');

const TimelineEventSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'in_transit', 'delivered', 'cancelled'],
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    note: {
      type: String,
      default: '',
    },
    updatedBy: {
      type: String,
      default: 'System',
    },
  },
  { _id: false },
);

const OrderSchema = new mongoose.Schema(
  {
    dispute: {
      status: String,
      reason: String,
      openedBy: String,
      openedAt: Date,
      resolution: String,
      resolvedAt: Date,
    },
    checkoutKey: String,
    checkoutGroup: { type: String, index: true },
    lineNumber: Number,
    origin: {
      district: String,
      state: String,
      harvestDate: Date,
      farmingType: String,
      mandiDate: Date,
      mandiPrice: Number,
    },
    crop: String,
    variety: String,
    refund: { reason: String, status: String, requestedAt: Date, response: String },
    deliveryFee: Number,
    deliveryDays: Number,
    review: { rating: Number, comment: String },
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: [true, 'Listing ID is required'],
      index: true,
    },
    buyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Consumer',
      required: [true, 'Buyer ID is required'],
      index: true,
    },
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Farmer',
      required: [true, 'Farmer ID is required'],
      index: true,
    },
    quantityKg: {
      type: Number,
      required: [true, 'Quantity in kg is required'],
      min: [1, 'Quantity must be at least 1 kg'],
    },
    agreedPrice: {
      type: Number,
      required: [true, 'Agreed price per kg is required'],
    },
    totalPaise: { type: Number, min: 0, validate: Number.isSafeInteger },
    totalAmount: {
      type: Number,
      required: [true, 'Total amount is required'],
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'in_transit', 'delivered', 'cancelled'],
      default: 'pending',
      index: true,
    },
    timeline: {
      type: [TimelineEventSchema],
      default: function () {
        return [
          {
            status: 'pending',
            timestamp: new Date(),
            note: 'Order placed by buyer. Awaiting farmer confirmation.',
            updatedBy: 'Buyer',
          },
        ];
      },
    },
    deliveryAddress: {
      street: { type: String, default: '' },
      village: { type: String, default: '' },
      district: { type: String, default: '' },
      state: { type: String, default: '' },
      pincode: { type: String, default: '' },
      contactPhone: { type: String, default: '' },
    },
    gatewayOrder: { type: String, unique: true, sparse: true },
    gatewayPayment: { type: String, unique: true, sparse: true },
    gatewayRefund: String,
    paidAt: Date,
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid'],
      default: 'pending',
    },
    paymentMethod: {
      type: String,
      enum: [
        'Razorpay',
        'Demo checkout',
        'Cash on Delivery',
        'Direct UPI Transfer',
        'Kisan Escrow Pay',
        'Bank Transfer',
      ],
      default: 'Direct UPI Transfer',
    },
  },
  {
    timestamps: true,
  },
);

OrderSchema.index(
  { buyerId: 1, checkoutKey: 1 },
  {
    unique: true,
    partialFilterExpression: { checkoutKey: { $type: 'string' } },
  },
);

OrderSchema.index({ buyerId: 1, createdAt: -1 });
OrderSchema.index({ farmerId: 1, createdAt: -1 });
OrderSchema.index({ listingId: 1, status: 1 });
OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ paymentMethod: 1, paymentStatus: 1, status: 1, createdAt: 1 });
OrderSchema.index({ 'dispute.status': 1, 'dispute.openedAt': -1 });
module.exports = mongoose.model('Order', OrderSchema);
