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
      default: [77.209, 28.6139], // Default Krishi Bhawan, Delhi [lng, lat]
    },
  },
  { _id: false },
);

const AdminSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
      maxlength: 254,
    },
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
      enum: ['admin'],
      default: 'admin',
      required: true,
    },
    location: {
      village: { type: String, default: 'Krishi Bhawan' },
      district: { type: String, default: 'Delhi' },
      state: { type: String, default: 'Delhi' },
      geo: {
        type: GeoSchema,
        default: () => ({ type: 'Point', coordinates: [77.209, 28.6139] }),
      },
    },
    verified: {
      type: Boolean,
      default: true,
    },
    adminLevel: {
      type: String,
      default: 'superadmin',
    },
  },
  {
    collection: 'admins',
    timestamps: true,
  },
);

// Compare password helper
AdminSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

// Return safe admin object without password hash
AdminSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  return obj;
};

module.exports = mongoose.model('Admin', AdminSchema);
