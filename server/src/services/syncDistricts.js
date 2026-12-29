const { sync } = require('./mandi');
const Listing = require('../models/Listing');
module.exports = async function syncDistricts(key, state = '--active', district) {
  const regions =
    state === '--active'
      ? await Listing.aggregate([
          { $match: { ...(await require('./availability')()), status: 'available' } },
          { $group: { _id: { state: '$location.state', district: '$location.district' } } },
          { $project: { _id: 0, state: '$_id.state', district: '$_id.district' } },
        ])
      : [{ state, district }];
  let failures = 0,
    updated = 0;
  for (const region of regions) {
    try {
      updated += await sync(region.state?.trim(), region.district?.trim(), key);
    } catch {
      failures++;
    }
  }
  return { districts: regions.length, updated, failures };
};
