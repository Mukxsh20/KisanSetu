// Keep traded commodities distinct. No fuzzy substitution of different crops.
const key = (state, district, crop) =>
  JSON.stringify(
    [state, district, crop].map((s) =>
      String(s || '')
        .trim()
        .toLowerCase(),
    ),
  );
const describe = (row) =>
  row
    ? {
        source: 'AGMARKNET · data.gov.in',
        date: row.date,
        fetchedAt: row.fetchedAt,
        price: row.avgPrice,
        observations: row.observations,
        stale: Date.now() - row.date.getTime() > 7 * 86400000,
      }
    : null;
module.exports = { key, describe };
