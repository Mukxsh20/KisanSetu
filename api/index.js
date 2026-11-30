const { app } = require('../server/src/index');
const { connectDB } = require('../server/src/config/db');
const { env } = require('../server/src/config/env');

module.exports = async (req, res) => {
  try {
    await connectDB(env.MONGO_URI);
    return app(req, res);
  } catch (error) {
    console.error('Serverless DB Connection Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Database connection failed',
      error: error.message,
    });
  }
};
