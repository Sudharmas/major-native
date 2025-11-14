const express = require('express');
const ExternalBooking = require('../models/ExternalBooking');

const router = express.Router();

// Query if a phone has active booking on external platforms
router.get('/status', async (req, res) => {
  const { phone } = req.query;
  const active = await ExternalBooking.findOne({ userPhone: phone, status: 'active' });
  res.json({ active: !!active });
});

// List bookings for testing
router.get('/bookings', async (_req, res) => {
  const list = await ExternalBooking.find().sort({ createdAt: -1 }).limit(100);
  res.json({ list });
});

// Create or update booking from external platform simulation
router.post('/bookings', async (req, res) => {
  const { provider, userPhone, rideNumber, status, pickup, drop, price, vehicleType } = req.body;
  const existing = await ExternalBooking.findOne({ provider, rideNumber });
  if (existing) {
    existing.status = status || existing.status;
    if (pickup) existing.pickup = pickup;
    if (drop) existing.drop = drop;
    if (price) existing.price = price;
    if (vehicleType) existing.vehicleType = vehicleType;
    await existing.save();
    return res.json({ ok: true, booking: existing });
  }
  const created = await ExternalBooking.create({ provider, userPhone, rideNumber, status, pickup, drop, price, vehicleType });
  res.json({ ok: true, booking: created });
});

module.exports = router;
