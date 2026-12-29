const Farmer = require('../models/Farmer');

// Keep scheduling independent of stock: a cancellation can restore stock without publishing it.
async function visible(session = null) {
  const suspended = await Farmer.distinct('_id', { suspended: true }).session(session);
  return {
    archived: { $ne: true },
    hidden: { $ne: true },
    paused: { $ne: true },
    $and: [
      { farmerId: { $nin: suspended } },
      { $or: [{ availableFrom: null }, { availableFrom: { $lte: new Date() } }] },
    ],
  };
}
module.exports = visible;
