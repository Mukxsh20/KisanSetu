module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (
    process.env.KISAN_TEST_RUNTIME ||
    process.env.MONGO_URI?.split('?')[0].endsWith('/kisan_setu_payment_test')
  )
    return res.status(503).end();
  if (!process.env.MONGO_URI || !process.env.CLIENT_URL) {
    return res.status(503).json({ success: false, message: 'Service configuration pending.' });
  }
  try {
    const { app } = require('../server/src/index');
    const { connectDB } = require('../server/src/config/db');
    const { env } = require('../server/src/config/env');
    await connectDB(env.MONGO_URI);
    return app(req, res);
  } catch (error) {
    console.error('API initialization failed', error.name, error.code);
    return res.status(503).json({ success: false, message: 'Service unavailable' });
  }
};
