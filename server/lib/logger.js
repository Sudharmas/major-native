const fs = require('fs');
const config = require('./config');

function logToFile(message) {
  try {
    fs.appendFileSync(config.LOG_FILE_PATH, `[${new Date().toISOString()}] ${message}\n`);
  } catch (e) {
    // ignore file log errors
  }
}

const logger = {
  info: (msg) => {
    console.log(msg);
    logToFile(`INFO: ${msg}`);
  },
  error: (msg) => {
    console.error(msg);
    logToFile(`ERROR: ${msg instanceof Error ? msg.stack || msg.message : msg}`);
  },
};

module.exports = { logger, logToFile };
