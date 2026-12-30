const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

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
      default: [73.8567, 18.5204], // Default Pune [lng, lat]
    },
  },
  { _id: false },
);

const FarmerSchema = new mongoose.Schema(
  {
    demo: { type: Boolean, immutable: true },
    suspended: { type: Boolean, default: false, index: true },
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      lowercase: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [30, 'Username cannot exceed 30 characters'],
      match: [/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      unique: true,
      trim: true,
      match: [/^[0-9+ ]{10,15}$/, 'Please enter a valid phone number'],
      index: true,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
    },
    role: {
      type: String,
      enum: ['farmer'],
      default: 'farmer',
      required: true,
    },
    location: {
      village: { type: String, default: '' },
      district: { type: String, default: 'Pune' },
      state: { type: String, default: 'Maharashtra' },
      geo: {
        type: GeoSchema,
        default: undefined,
      },
    },
    verified: {
      type: Boolean,
      default: false,
    },
    verificationNote: String,
    farmerDetails: {
      farmSizeAcres: { type: Number, default: 5 },
      primaryCrops: [{ type: String }],
      farmingType: {
        type: String,
        enum: ['Organic', 'Natural', 'Conventional', 'Hydroponic'],
        default: 'Conventional',
      },
      kycDocumentNote: { type: String, default: '' },
      verifiedAt: { type: Date },
    },
  },
  {
    collection: 'farmers',
    timestamps: true,
  },
);

// Geo index for proximity queries
FarmerSchema.index({ 'location.geo': '2dsphere' });

// Compare password helper
FarmerSchema.methods.comparePassword = async function (candidatePassword) {
  if (this.demo) return false;
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

// Return safe farmer object without password hash
FarmerSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  return obj;
};

FarmerSchema.index({ suspended: 1, _id: 1 });
FarmerSchema.index({ verified: 1, createdAt: -1 });
module.exports = mongoose.model('Farmer', FarmerSchema);
