const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Driver = require('../models/Driver');
const ExternalBooking = require('../models/ExternalBooking');
const { logger } = require('./logger');

const SeedSchema = new mongoose.Schema(
  { key: { type: String, unique: true } },
  { collection: 'seeds_state' }
);
const Seed = mongoose.model('Seed', SeedSchema);

async function ensureSeeded() {
  const exists = await Seed.findOne({ key: 'initial' });
  if (exists) return;

  const passwordHash = await bcrypt.hash('password', 8);
  // Users
  await User.create(
    [
      { name: 'Alice', phone: '9000010001', email: 'alice@example.com', passwordHash },
      { name: 'Bob', phone: '9000010002', email: 'bob@example.com', passwordHash },
    ],
    { ordered: false }
  ).catch(() => {});

  // Drivers
  await Driver.create(
    [
      {
        name: 'Dinesh',
        phone: '8000010001',
        passwordHash,
        vehicleNumber: 'KA01AB1234',
        vehicleType: 'car',
        location: { lat: 12.9716, lng: 77.5946, updatedAt: new Date() },
      },
      {
        name: 'Ravi',
        phone: '8000010002',
        passwordHash,
        vehicleNumber: 'KA02CD5678',
        vehicleType: 'bike',
        location: { lat: 12.972, lng: 77.6, updatedAt: new Date() },
      },
    ],
    { ordered: false }
  ).catch(() => {});

  // External mock bookings for Uber and Ola (none active initially)
  await ExternalBooking.create(
    [
      { provider: 'uber', userPhone: '9000010002', status: 'completed' },
      { provider: 'ola', userPhone: '9000010002', status: 'cancelled' },
    ],
    { ordered: false }
  ).catch(() => {});

  await Seed.create({ key: 'initial' });
  logger.info('Database seeded with dummy data');
}

module.exports = { ensureSeeded };
