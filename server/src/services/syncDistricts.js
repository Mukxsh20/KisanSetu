const { sync, download, aggregate, save } = require('./mandi');
const Listing = require('../models/Listing');
module.exports = async function syncDistricts(key, state = '--active', district, request = fetch) {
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

  try {
    if (state !== '--active')
      return { districts: 1, updated: await sync(state, district, key, request), failures: 0 };
    // Validate every page before publishing any district. One request per district exceeds the provider quota.
    const records = await download(key, request);
    const grouped = new Map();
    const regionKey = (state, district) =>
      JSON.stringify([state?.trim(), district?.trim()]).toLowerCase();
    for (const row of records) {
      if (typeof row.state !== 'string' || typeof row.district !== 'string') continue;
      const id = regionKey(row.state, row.district);
      if (!grouped.has(id)) grouped.set(id, []);
      grouped.get(id).push(row);
    }
    let empty = 0;
    const rows = regions.flatMap(({ state, district }) => {
      const data = aggregate(
        grouped.get(regionKey(state, district)) || [],
        state.trim(),
        district.trim(),
      );
      if (!data.length) empty++;
      return data;
    });
    if (!rows.length) throw Error('No valid district prices');
    const updated = await save(rows);
    console.info('Mandi import complete', {
      records: records.length,
      districts: regions.length,
      updated,
      empty,
    });
    return { districts: regions.length, updated, empty, failures: 0 };
  } catch (error) {
    const safe =
      /^(Mandi HTTP \d{3}|Mandi empty response \d+|Mandi non-JSON response|Incomplete mandi response|No valid district prices)$/;
    console.warn('Mandi import failed', safe.test(error.message) ? error.message : error.name);
    return { districts: regions.length, updated: 0, failures: 1 };
  }
};
