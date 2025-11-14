const mongoose = require('mongoose');

const LatLngSchema = new mongoose.Schema(
  {
    lat: Number,
    lng: Number,
    address: String,
  },
  { _id: false }
);

const RideSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    userPhone: { type: String, index: true },
    provider: { type: String, enum: ['uber', 'ola', 'ridersone'] },
    vehicleType: {
      type: String,
      enum: ['bike', 'auto', 'car', 'car_ac', 'sedan', 'car_xl'],
    },
    pickup: LatLngSchema,
    drop: LatLngSchema,
    price: Number,
    etaMinutes: Number,
    distanceKm: Number,
    status: {
      type: String,
      enum: ['pending', 'accepted', 'started', 'completed', 'cancelled'],
      default: 'pending',
      index: true,
    },
    active: { type: Boolean, default: true, index: true },
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver' },
    driverSnapshot: {
      name: String,
      phone: String,
      vehicleNumber: String,
      vehicleType: String,
    },
    allowedCancelUntil: Date,
    cancelPenaltyApplied: { type: Boolean, default: false },
    bookingAt: { type: Date, default: Date.now },
    acceptedAt: Date,
    startedAt: Date,
    completedAt: Date,
    otpCode: String, // convenience copy
    rideNumber: { type: String, unique: true },
  },
  { timestamps: true, collection: 'rides_data' }
);

module.exports = mongoose.model('Ride', RideSchema);
