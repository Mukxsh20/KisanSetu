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
  // Keep a reference market on the homepage even before the first listing.
  if (
    state === '--active' &&
    !regions.some(
      (r) =>
        r.state?.trim().toLowerCase() === 'maharashtra' &&
        r.district?.trim().toLowerCase() === 'pune',
    )
  )
    regions.unshift({ state: 'Maharashtra', district: 'Pune' });
  let failures = 0,
    updated = 0;
  for (const region of regions) {
    try {
      updated += await sync(region.state?.trim(), region.district?.trim(), key);
    } catch (error) {
      // Never log the request URL, raw upstream response or API key.
      const safe =
        /^(Mandi HTTP \d{3}|Mandi empty response \d+|Mandi non-JSON response|Incomplete mandi response|No valid district prices)$/;
      console.warn('Mandi import failed', safe.test(error.message) ? error.message : error.name);
      failures++;
    }
  }
  return { districts: regions.length, updated, failures };
};
