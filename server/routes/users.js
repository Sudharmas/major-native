const express = require('express');
const { auth, requireRole } = require('../middleware/auth');
const Ride = require('../models/Ride');
const Driver = require('../models/Driver');
const Otp = require('../models/Otp');
const ExternalBooking = require('../models/ExternalBooking');
const { haversineDistanceKm, priceEstimate, etaMinutes, generateRideNumber, generateOtp, minutesFromNow } = require('../lib/util');
const { logToFile } = require('../lib/logger');

const router = express.Router();

// Helper: check external platforms for active bookings with same phone
async function hasActiveExternal(phone) {
  const active = await ExternalBooking.findOne({ userPhone: phone, status: 'active' });
  return !!active;
}

// GET active ride or block info
router.get('/active-ride', auth(), requireRole('user'), async (req, res) => {
  const phone = req.query.phone;
  const activeRide = await Ride.findOne({ userPhone: phone, active: true }).sort({ createdAt: -1 });
  const blocked = await hasActiveExternal(phone);
  res.json({ activeRide, blocked });
});

// POST quotes: { pickup:{lat,lng}, drop:{lat,lng} }
router.post('/quotes', auth(), requireRole('user'), async (req, res) => {
  try {
    const { pickup, drop } = req.body;
    const userPhone = req.body.userPhone;
    if (await hasActiveExternal(userPhone)) {
      return res.status(409).json({ error: 'Active ride exists on another platform.' });
    }
    const distanceKm = haversineDistanceKm(pickup, drop);
    const types = ['bike', 'auto', 'car', 'car_ac', 'sedan', 'car_xl'];
    const providers = ['uber', 'ola'];
    const quotes = [];
    for (const vehicleType of types) {
      for (const provider of providers) {
        const price = priceEstimate(vehicleType, distanceKm) * (provider === 'uber' ? 1.05 : 1.0);
        const eta = Math.max(3, etaMinutes(distanceKm) - 5);
        quotes.push({ provider, vehicleType, price: Math.round(price), etaMinutes: eta });
      }
    }
    res.json({ distanceKm, quotes });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// POST book ride
// body: { userId, userPhone, pickup, drop, provider, vehicleType }
router.post('/book', auth(), requireRole('user'), async (req, res) => {
  try {
    const { userId, userPhone, pickup, drop, provider, vehicleType } = req.body;
    if (await hasActiveExternal(userPhone)) {
      return res.status(409).json({ error: 'Active ride exists on another platform.' });
    }
    const distanceKm = haversineDistanceKm(pickup, drop);
    const price = priceEstimate(vehicleType, distanceKm);
    const eta = etaMinutes(distanceKm);

    // choose nearest driver snapshot for cancel window calc
    const drivers = await Driver.find({ vehicleType }).limit(20);
    let nearestKm = 3;
    if (drivers.length) {
      nearestKm = Math.min(
        ...drivers.map((d) => (d.location ? haversineDistanceKm(pickup, d.location) : 999))
      );
    }
    const cancelWindowMin = nearestKm < 2 ? 2 : 5;
    const rideNumber = generateRideNumber();
    const otpCode = generateOtp();
    const ride = await Ride.create({
      userId,
      userPhone,
      provider,
      vehicleType,
      pickup,
      drop,
      price,
      etaMinutes: eta,
      distanceKm,
      rideNumber,
      otpCode,
      allowedCancelUntil: minutesFromNow(cancelWindowMin),
    });
    await Otp.create({ rideNumber, code: otpCode });

    // Broadcast to external providers DB to block cross-platform booking
    await ExternalBooking.create({ provider, userPhone, rideNumber, status: 'active', pickup, drop, price, vehicleType });
    // also mirror active status to the other provider to simulate lock
    const other = provider === 'uber' ? 'ola' : 'uber';
    await ExternalBooking.create({ provider: other, userPhone, rideNumber, status: 'active', pickup, drop, price, vehicleType });

    logToFile(`Ride booked ${rideNumber} for ${userPhone} via ${provider}`);
    res.json({ rideNumber, otpCode, ride });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Cancel ride
router.post('/cancel', auth(), requireRole('user'), async (req, res) => {
  try {
    const { rideNumber } = req.body;
    const ride = await Ride.findOne({ rideNumber });
    if (!ride) return res.status(404).json({ error: 'Ride not found' });
    if (new Date() > new Date(ride.allowedCancelUntil)) {
      return res.status(403).json({ error: 'Cancellation window closed' });
    }
    ride.status = 'cancelled';
    ride.active = false;
    await ride.save();
    await Otp.deleteOne({ rideNumber });
    await ExternalBooking.updateMany({ userPhone: ride.userPhone, rideNumber }, { status: 'cancelled' });
    logToFile(`Ride cancelled ${rideNumber}`);
    res.json({ ok: true, message: 'Ride cancelled without penalty within allowed time.' });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Raise cancellation request (after window) leading to penalty handling (stub)
router.post('/raise-cancellation', auth(), requireRole('user'), async (req, res) => {
  try {
    const { rideNumber } = req.body;
    const ride = await Ride.findOne({ rideNumber });
    if (!ride) return res.status(404).json({ error: 'Ride not found' });
    ride.cancelPenaltyApplied = true; // simulate payment of 50 rs required
    ride.status = 'cancelled';
    ride.active = false;
    await ride.save();
    await Otp.deleteOne({ rideNumber });
    await ExternalBooking.updateMany({ userPhone: ride.userPhone, rideNumber }, { status: 'cancelled' });
    res.json({ ok: true, message: 'Cancellation requested and penalty of 50 rs applied.' });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Ride status
router.get('/ride/:rideNumber', auth(), requireRole('user'), async (req, res) => {
  const ride = await Ride.findOne({ rideNumber: req.params.rideNumber });
  if (!ride) return res.status(404).json({ error: 'Ride not found' });
  const driver = ride.driverId ? await Driver.findById(ride.driverId) : null;
  res.json({ ride, driver });
});

// Finalize ride from user side (thank you page action)
router.post('/finalize', auth(), requireRole('user'), async (req, res) => {
  const { rideNumber } = req.body;
  const ride = await Ride.findOne({ rideNumber });
  if (!ride) return res.status(404).json({ error: 'Ride not found' });
  ride.status = 'completed';
  ride.active = false;
  ride.completedAt = new Date();
  await ride.save();
  await Otp.deleteOne({ rideNumber });
  await ExternalBooking.updateMany({ userPhone: ride.userPhone, rideNumber }, { status: 'completed' });
  res.json({ ok: true });
});

module.exports = router;
