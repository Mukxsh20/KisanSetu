const mongoose = require('mongoose');
let connecting;
async function initialize(uri) {
  const production = process.env.NODE_ENV === 'production' || !!process.env.VERCEL;
  const conn = await mongoose.connect(uri, {
    autoIndex: false,
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
    monitorCommands: production || process.env.MONITOR_DB === 'true',
  });
  const client = conn.connection.getClient();
  if (production || process.env.MONITOR_DB === 'true') {
    client.on('commandSucceeded', (event) => {
      if (event.duration >= 250)
        console.warn(
          JSON.stringify({ type: 'slow_query', operation: event.commandName, ms: event.duration }),
        );
    });
  }
  try {
    const models = [
      require('../models/Admin'),
      require('../models/Consumer'),
      require('../models/Farmer'),
      require('../models/Listing'),
      require('../models/Order'),
      require('../models/PriceHistory'),
      require('../models/Shopping'),
    ];
    models.push(
      require('../models/Identity').Identity,
      require('../models/Audit').Audit,
      require('../middleware/auth').Session,
    );
    await Promise.all(models.map((model) => model.createIndexes()));
  } catch (error) {
    await mongoose.disconnect();
    throw error;
  }
  console.log('MongoDB connected and indexes checked');
  return conn;
}
async function connectDB(uri) {
  if (connecting) return connecting;
  if (mongoose.connection.readyState === 1) return mongoose;
  connecting = initialize(uri);
  try {
    return await connecting;
  } finally {
    connecting = null;
  }
}
module.exports = { connectDB };
