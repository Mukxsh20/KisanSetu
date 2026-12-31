// This endpoint runs as its own Vercel function. Refuse a shared server module or
// connection rather than allowing the sandbox to use the public marketplace.
const database = 'kisan_setu_payment_test';
let sandbox;
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const unavailable = () => res.status(503).json({ message: 'Payment sandbox unavailable.' });
  if (process.env.PAYMENT_SANDBOX !== 'enabled') return res.status(404).end();
  const path = req.url.replace(/^\/payment-test(?=\/api\/)/, '');
  if (
    !/^\/api\/(auth\/(login|logout|me)|payments|listings|shopping|orders|desk|admin|ready|price-trends)([/?]|$)/.test(
      path,
    )
  )
    return res.status(404).end();
  try {
    if (!sandbox) {
      if (
        require.cache[require.resolve('../server/src/config/env')] ||
        require('mongoose').connection.readyState !== 0
      )
        return unavailable();
      const uri = new URL(process.env.MONGO_URI);
      if (uri.pathname === '/' + database) return unavailable();
      uri.pathname = '/' + database;
      Object.assign(process.env, {
        MONGO_URI: uri.href,
        APP_ENV: 'staging',
        KISAN_TEST_RUNTIME: 'payment-test',
        RAZORPAY_MODE: 'test',
        RAZORPAY_KEY_ID: process.env.RAZORPAY_TEST_KEY_ID || '',
        RAZORPAY_KEY_SECRET: process.env.RAZORPAY_TEST_KEY_SECRET || '',
        RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_TEST_WEBHOOK_SECRET || '',
        DATA_GOV_IN_API_KEY: '',
        CRON_SECRET: '',
      });
      const { app } = require('../server/src/index');
      const { connectDB } = require('../server/src/config/db');
      sandbox = { app, connectDB, uri: uri.href };
    }
    const db = await sandbox.connectDB(sandbox.uri);
    if (db.connection.name !== database || process.env.RAZORPAY_MODE !== 'test')
      return unavailable();
    req.url = path;
    return sandbox.app(req, res);
  } catch (error) {
    console.error('Sandbox initialization failed', error.name, error.code);
    return unavailable();
  }
};
