/* Express server for Ridersone full-stack app */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const { connectDb } = require('./lib/db');
const { logger, logToFile } = require('./lib/logger');
const { ensureSeeded } = require('./lib/seed');
const config = require('./lib/config');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/drivers', require('./routes/drivers'));
app.use('/api/maps', require('./routes/maps'));
app.use('/api/webhooks', require('./routes/webhooks'));
app.use('/api/external', require('./routes/external'));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'Ridersone API', time: new Date().toISOString() });
});

const PORT = process.env.PORT || 4000;

async function start() {
  await connectDb();
  await ensureSeeded();
  app.listen(PORT, () => {
    logger.info(`Server listening on :${PORT}`);
    logToFile(`Server started at ${new Date().toISOString()} on port ${PORT}`);
  });
}

start().catch((e) => {
  logger.error(e);
  process.exit(1);
});
