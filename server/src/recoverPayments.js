const { env } = require('./config/env');
const { connectDB } = require('./config/db');
const { enabled } = require('./services/payments');
const { recover } = require('./services/paymentRecovery');
async function main() {
  if (!enabled()) throw Error('Gateway unavailable');
  await connectDB(env.MONGO_URI);
  const result = await recover();
  console.log(result);
  if (result.errors) process.exitCode = 1;
}
main()
  .catch(() => {
    console.error('Payment reconciliation failed. Check configuration and service availability.');
    process.exitCode = 1;
  })
  .finally(() => require('mongoose').disconnect());
