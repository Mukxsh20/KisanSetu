const { env } = require('./config/env');
const { connectDB } = require('./config/db');
const syncDistricts = require('./services/syncDistricts');
async function main() {
  const [state, district] = process.argv.slice(2);
  const key = process.env.DATA_GOV_IN_API_KEY;
  if (!key || !state || (state !== '--active' && !district)) throw Error('Configuration required');
  await connectDB(env.MONGO_URI);
  const result = await syncDistricts(key, state, district);
  console.log(result);
  if (result.failures) process.exitCode = 1;
}
main()
  .catch(() => {
    console.error('Mandi import failed. Check the API key, district, state and feed availability.');
    process.exitCode = 1;
  })
  .finally(() => require('mongoose').disconnect());
