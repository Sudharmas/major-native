const path = require('path');

const config = {
  MAPQUEST_API_KEY: process.env.MAPQUEST_API_KEY || '1kEXTPtRfpFlTaUI55gHXD0u4vfw2yVs',
  MONGODB_URI:
    process.env.MONGODB_URI || 'mongodb+srv://keerthikcoorgdu_db_user:1HgrEI0dpmXtN0Gx@data.vdj02zc.mongodb.net/?appName=Data',
  JWT_SECRET: process.env.JWT_SECRET || 'ridersone_dev_secret',
  LOG_FILE_PATH: path.join(__dirname, '../../log_details.txt'),
};

module.exports = config;
