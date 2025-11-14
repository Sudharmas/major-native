const mongoose = require('mongoose');

const ExternalBookingSchema = new mongoose.Schema(
  {
    provider: { type: String, enum: ['uber', 'ola'], index: true },
    userPhone: { type: String, index: true },
    rideNumber: { type: String, index: true },
    status: { type: String, enum: ['active', 'completed', 'cancelled'], index: true },
    pickup: { lat: Number, lng: Number },
    drop: { lat: Number, lng: Number },
    price: Number,
    vehicleType: String,
  },
  { timestamps: true, collection: 'external_bookings' }
);

module.exports = mongoose.model('ExternalBooking', ExternalBookingSchema);
