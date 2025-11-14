const express = require('express');
const Ride = require('../models/Ride');
const ExternalBooking = require('../models/ExternalBooking');
const Otp = require('../models/Otp');
const { logToFile } = require('../lib/logger');

const router = express.Router();

// Receive external platform ride updates
// body: { provider, rideNumber, userPhone, status }
router.post('/ride-status', async (req, res) => {
  try {
    const { provider, rideNumber, userPhone, status } = req.body;
    await ExternalBooking.updateMany({ rideNumber, userPhone }, { status });
    const ride = await Ride.findOne({ rideNumber });
    if (ride) {
      if (status === 'cancelled') {
        ride.status = 'cancelled';
        ride.active = false;
        await Otp.deleteOne({ rideNumber });
      } else if (status === 'completed') {
        ride.status = 'completed';
        ride.active = false;
        await Otp.deleteOne({ rideNumber });
      }
      await ride.save();
    }
    logToFile(`Webhook ride-status ${rideNumber} -> ${status} from ${provider}`);
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

module.exports = router;
