const dns = require('dns');
const mongoose = require('mongoose');
const { config } = require('./env');

let isConnected = false;

async function connectDatabase() {
  if (isConnected) return mongoose.connection;

  if (!config.mongodbUri) {
    console.warn(
      '[DB] MONGODB_URI is not set in backend/.env. Server will start, but database-backed endpoints will return 503 until MongoDB Atlas is configured.'
    );
    return null;
  }

  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(config.mongodbUri, {
      serverSelectionTimeoutMS: 10000,
    });
    isConnected = true;
    console.log(`[DB] Connected to MongoDB: ${mongoose.connection.name}`);
    return mongoose.connection;
  } catch (error) {
    // Windows / ISP DNS fallback for MongoDB Atlas SRV lookup failures
    if (error.message && /querySrv|ECONNREFUSED|ENOTFOUND/i.test(error.message)) {
      try {
        console.warn('[DB] Default DNS failed SRV lookup. Retrying with public DNS (8.8.8.8, 1.1.1.1)...');
        dns.setServers(['8.8.8.8', '1.1.1.1']);
        await mongoose.connect(config.mongodbUri, {
          serverSelectionTimeoutMS: 10000,
        });
        isConnected = true;
        console.log(`[DB] Connected to MongoDB: ${mongoose.connection.name}`);
        return mongoose.connection;
      } catch (retryError) {
        console.error('[DB] MongoDB connection failed on retry:', retryError.message);
        isConnected = false;
        return null;
      }
    }
    console.error('[DB] MongoDB connection failed:', error.message);
    isConnected = false;
    return null;
  }
}

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

module.exports = { connectDatabase, isDatabaseConnected };
