const mongoose = require('mongoose');

async function connectDB(mongoUri) {
  try {
    const conn = await mongoose.connect(mongoUri, {
      autoIndex: true, // Build 2dsphere and unique indexes in dev
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
}

module.exports = { connectDB };
