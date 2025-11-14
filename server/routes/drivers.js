const express = require('express');
const { auth, requireRole } = require('../middleware/auth');
const Ride = require('../models/Ride');
const Driver = require('../models/Driver');
const Otp = require('../models/Otp');
const ExternalBooking = require('../models/ExternalBooking');
const { haversineDistanceKm } = require('../lib/util');
const { logToFile } = require('../lib/logger');

const router = express.Router();

// List available active rides (status pending or accepted without driver)
router.get('/available', auth(), requireRole('driver'), async (req, res) => {
  const rides = await Ride.find({ active: true, status: { $in: ['pending', 'accepted'] }, driverId: null }).sort({ createdAt: -1 }).limit(50);
  res.json({ rides });
});

// Driver update location
router.post('/location', auth(), requireRole('driver'), async (req, res) => {
  const { lat, lng } = req.body;
  await Driver.findByIdAndUpdate(req.auth.id, { location: { lat, lng, updatedAt: new Date() } });
  res.json({ ok: true });
});

// Accept a ride
router.post('/accept', auth(), requireRole('driver'), async (req, res) => {
  const { rideNumber } = req.body;
  const ride = await Ride.findOne({ rideNumber });
  if (!ride || !ride.active) return res.status(404).json({ error: 'Ride not available' });
  if (ride.driverId) return res.status(409).json({ error: 'Ride already accepted' });
  const driver = await Driver.findById(req.auth.id);
  ride.driverId = driver._id;
  ride.driverSnapshot = {
    name: driver.name,
    phone: driver.phone,
    vehicleNumber: driver.vehicleNumber,
    vehicleType: driver.vehicleType,
  };
  ride.status = 'accepted';
  ride.acceptedAt = new Date();
  await ride.save();
  logToFile(`Ride ${rideNumber} accepted by driver ${driver.phone}`);
  res.json({ ok: true, ride });
});

// Start ride with OTP
router.post('/start', auth(), requireRole('driver'), async (req, res) => {
  const { rideNumber, otp } = req.body;
  const ride = await Ride.findOne({ rideNumber });
  if (!ride || !ride.active) return res.status(404).json({ error: 'Ride not available' });
  if (!ride.driverId || String(ride.driverId) !== req.auth.id) return res.status(403).json({ error: 'Not your ride' });
  const found = await Otp.findOne({ rideNumber });
  if (!found || found.code !== otp) return res.status(401).json({ error: 'Invalid OTP' });
  ride.status = 'started';
  ride.startedAt = new Date();
  await ride.save();
  res.json({ ok: true, ride });
});

// Complete ride
router.post('/complete', auth(), requireRole('driver'), async (req, res) => {
  const { rideNumber } = req.body;
  const ride = await Ride.findOne({ rideNumber });
  if (!ride) return res.status(404).json({ error: 'Ride not found' });
  if (!ride.driverId || String(ride.driverId) !== req.auth.id) return res.status(403).json({ error: 'Not your ride' });
  ride.status = 'completed';
  ride.active = false;
  ride.completedAt = new Date();
  await ride.save();
  await Otp.deleteOne({ rideNumber });
  await ExternalBooking.updateMany({ userPhone: ride.userPhone, rideNumber }, { status: 'completed' });
  logToFile(`Ride ${rideNumber} completed`);
  res.json({ ok: true, ride });
});

// Driver cancels ride only at drop location (simplified: allow cancel with penalty flag)
router.post('/cancel', auth(), requireRole('driver'), async (req, res) => {
  const { rideNumber } = req.body;
  const ride = await Ride.findOne({ rideNumber });
  if (!ride) return res.status(404).json({ error: 'Ride not found' });
  if (!ride.driverId || String(ride.driverId) !== req.auth.id) return res.status(403).json({ error: 'Not your ride' });
  ride.status = 'cancelled';
  ride.active = false;
  ride.cancelPenaltyApplied = true; // penalty to driver stub
  await ride.save();
  await Otp.deleteOne({ rideNumber });
  await ExternalBooking.updateMany({ userPhone: ride.userPhone, rideNumber }, { status: 'cancelled' });
  res.json({ ok: true, ride, message: 'Cancelled with 50 rs penalty (stub).' });
});

module.exports = router;
