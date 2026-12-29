const History = require('../models/PriceHistory');
const { key: marketKey } = require('./marketPrices');
const resource = '9ef84268-d588-465a-a308-a864a43d0070';
const same = (a, b) => typeof a === 'string' && a.trim().toLowerCase() === b.toLowerCase();
function aggregate(records, state, district) {
  const groups = new Map();
  for (const row of records) {
    if (
      !same(row.state, state) ||
      !same(row.district, district) ||
      typeof row.commodity !== 'string' ||
      !row.commodity.trim()
    )
      continue;
    const parts = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(row.arrival_date);
    if (!parts) continue;
    const iso = parts[3] + '-' + parts[2] + '-' + parts[1];
    const date = new Date(iso);
    if (isNaN(+date) || date.toISOString().slice(0, 10) !== iso || date > Date.now() + 19800000)
      continue;
    const [min, modal, max] = [row.min_price, row.modal_price, row.max_price].map(Number);
    if (!(0 < min && min <= modal && modal <= max && Number.isFinite(max))) continue;
    const crop = row.commodity.trim();
    const key = crop.toLowerCase() + iso;
    const g = groups.get(key) || {
      crop,
      date,
      state,
      district,
      min,
      max,
      sum: 0,
      count: 0,
      modalPrices: [],
      markets: new Set(),
    };
    g.min = Math.min(g.min, min);
    g.max = Math.max(g.max, max);
    if (typeof row.market === 'string' && row.market.trim()) g.markets.add(row.market.trim());
    g.modalPrices.push(modal);
    g.sum += modal;
    g.count++;
    groups.set(key, g);
  }
  // AGMARKNET quotes rupees per quintal. Average modal prices before converting to kg.
  return [...groups.values()].map(({ crop, date, min, max, sum, count, modalPrices, markets }) => ({
    crop,
    date,
    state,
    district,
    marketKey: marketKey(state, district, crop),
    minPrice: min / 100,
    maxPrice: max / 100,
    avgPrice: Math.round(sum / count) / 100,
    observations: count,
    markets: [...markets].sort(),
    modalPrices,
    fetchedAt: new Date(),
    source: 'mandi_api',
  }));
}
async function download(key, request = fetch, state, district) {
  if (!key) throw Error('Missing data.gov.in key');
  const records = [];
  let total;
  do {
    const url = new URL('https://api.data.gov.in/resource/' + resource);
    url.search = new URLSearchParams({
      'api-key': key.trim(),
      format: 'json',
      ...(state ? { 'filters[state.keyword]': state, 'filters[district]': district } : {}),
      limit: state ? 500 : 5000,
      offset: records.length,
    });
    const res = await request(url, { signal: AbortSignal.timeout(30000), redirect: 'error' });
    if (!res.ok) throw Error('Mandi HTTP ' + res.status);
    if (res.headers.get('content-type')?.includes('text/html'))
      throw Error('Mandi non-JSON response');
    const data = await res.json();
    if (!data.records?.length)
      throw Error('Mandi empty response ' + (Number(data.status_code) || Number(data.total) || 0));
    if (total === undefined) total = Number(data.total);
    if (
      !Number.isSafeInteger(total) ||
      total > 25000 ||
      total !== Number(data.total) ||
      !Array.isArray(data.records) ||
      !data.records.length ||
      Number(data.offset) !== records.length
    )
      throw Error('Incomplete mandi response');
    records.push(...data.records);
  } while (records.length < total);
  if (records.length !== total) throw Error('Incomplete mandi response');
  return records;
}
async function sync(state, district, key, request = fetch) {
  if (!state || !district) throw Error('Missing district');
  const rows = aggregate(await download(key, request, state, district), state, district);
  if (!rows.length) throw Error('No valid district prices');
  return save(rows);
}
async function save(rows) {
  await History.db.transaction(async (session) =>
    History.bulkWrite(
      rows.map((row) => ({
        updateOne: {
          filter: {
            feedKey: JSON.stringify([row.state, row.district, row.crop, row.date]).toLowerCase(),
          },
          update: { $set: row },
          upsert: true,
        },
      })),
      { session },
    ),
  );
  return rows.length;
}
module.exports = { aggregate, sync, download, save };
