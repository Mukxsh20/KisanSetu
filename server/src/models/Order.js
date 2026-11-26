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
  { _id: false }
);

const OrderSchema = new mongoose.Schema(
  {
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
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid'],
      default: 'pending',
    },
    paymentMethod: {
      type: String,
      enum: ['Cash on Delivery', 'Direct UPI Transfer', 'Kisan Escrow Pay', 'Bank Transfer'],
      default: 'Direct UPI Transfer',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Order', OrderSchema);
