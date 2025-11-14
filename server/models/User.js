const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema(
  {
    name: String,
    phone: { type: String, unique: true, index: true },
    email: { type: String, unique: true, sparse: true },
    passwordHash: String,
  },
  { timestamps: true, collection: 'Users_data' }
);

module.exports = mongoose.model('User', UserSchema);
