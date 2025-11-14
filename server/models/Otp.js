const mongoose = require('mongoose');

const OtpSchema = new mongoose.Schema(
  {
    rideNumber: { type: String, unique: true, index: true },
    code: String,
  },
  { timestamps: true, collection: 'otp_users' }
);

module.exports = mongoose.model('Otp', OtpSchema);
