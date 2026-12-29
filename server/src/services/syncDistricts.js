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
  if (state === '--active') {
    for (const { state, district } of require('../../../client/src/cities.json')) {
      if (
        !regions.some(
          (r) =>
            r.state?.trim().toLowerCase() === state.toLowerCase() &&
            r.district?.trim().toLowerCase() === district.toLowerCase(),
        )
      )
        regions.push({ state, district });
    }
  }
  let failures = 0,
    updated = 0,
    empty = 0;
  const pending = [...regions];
  async function worker() {
    while (pending.length) {
      const region = pending.shift();
      try {
        const count = await sync(
          region.state?.trim(),
          region.district?.trim(),
          key,
          fetch,
          state === '--active',
        );
        updated += count;
        if (!count) empty++;
      } catch (error) {
        // Never log the request URL, raw upstream response or API key.
        const safe =
          /^(Mandi HTTP \d{3}|Mandi empty response \d+|Mandi non-JSON response|Incomplete mandi response|No valid district prices)$/;
        console.warn('Mandi import failed', safe.test(error.message) ? error.message : error.name);
        failures++;
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  return { districts: regions.length, updated, failures, empty };
};
