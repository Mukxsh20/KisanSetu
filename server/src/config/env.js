const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function validateEnv() {
  const required = ['MONGO_URI', ...(process.env.NODE_ENV === 'production' || process.env.VERCEL ? ['CLIENT_URL'] : [])];
  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    console.error('\n❌ [BOOT ERROR] Missing required environment variables:');
    missing.forEach((k) => console.error(`   - ${k}`));
    console.error('Please verify your server/.env file or set these variables.\n');
    process.exit(1);
  }

  return {
    PORT: process.env.PORT || 5001,
    NODE_ENV: process.env.NODE_ENV || 'development',
    MONGO_URI: process.env.MONGO_URI,
    CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  };
}

module.exports = {
  env: validateEnv(),
  validateEnv,
};
