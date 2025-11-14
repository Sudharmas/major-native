const mongoose = require('mongoose');
const config = require('./config');
const { logger } = require('./logger');

let connected = false;

async function connectDb() {
  if (connected) return mongoose.connection;
  mongoose.set('strictQuery', true);
  await mongoose.connect(config.MONGODB_URI, {
    dbName: 'ridersone',
  });
  connected = true;
  logger.info('Connected to MongoDB');
  return mongoose.connection;
}

module.exports = { connectDb };
