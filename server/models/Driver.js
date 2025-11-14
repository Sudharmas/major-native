const mongoose = require('mongoose');

const DriverSchema = new mongoose.Schema(
  {
    name: String,
    phone: { type: String, unique: true, index: true },
    passwordHash: String,
    vehicleNumber: String,
    vehicleType: {
      type: String,
      enum: ['bike', 'auto', 'car', 'car_ac', 'sedan', 'car_xl'],
    },
    location: {
      lat: Number,
      lng: Number,
      updatedAt: Date,
    },
  },
  { timestamps: true, collection: 'driver_data' }
);

module.exports = mongoose.model('Driver', DriverSchema);
