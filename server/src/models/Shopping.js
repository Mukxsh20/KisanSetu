const mongoose = require('mongoose');

// The first address is the buyer's default. Never include this document in public profiles.
const item = new mongoose.Schema(
  {
    id: String,
    crop: String,
    price: Number,
    qty: Number,
  },
  { _id: false },
);
const address = new mongoose.Schema(
  {
    label: String,
    street: String,
    village: String,
    district: String,
    state: String,
    pincode: String,
    contactPhone: String,
  },
  { _id: false },
);
module.exports = mongoose.model(
  'Shopping',
  new mongoose.Schema(
    {
      _id: mongoose.Schema.Types.ObjectId,
      revision: { type: Number, default: 0 },
      cart: [item],
      saved: [item],
      addresses: [address],
    },
    { versionKey: false },
  ),
);
