const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Driver = require('../models/Driver');
const config = require('../lib/config');
const { logger } = require('../lib/logger');

const router = express.Router();

function sign(user, role) {
  return jwt.sign({ id: user._id, role }, config.JWT_SECRET, { expiresIn: '7d' });
}

router.post('/signup', async (req, res) => {
  try {
    const { role, name, phone, email, password, vehicleNumber, vehicleType } = req.body;
    const passwordHash = await bcrypt.hash(password || 'password', 8);
    if (role === 'driver') {
      const driver = await Driver.create({ name, phone, passwordHash, vehicleNumber, vehicleType });
      res.json({ token: sign(driver, 'driver'), role: 'driver', profile: driver });
    } else {
      const user = await User.create({ name, phone, email, passwordHash });
      res.json({ token: sign(user, 'user'), role: 'user', profile: user });
    }
  } catch (e) {
    logger.error(e);
    res.status(400).json({ error: e.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { role, phone, password } = req.body;
    const Model = role === 'driver' ? Driver : User;
    const user = await Model.findOne({ phone });
    if (!user) return res.status(404).json({ error: 'Account not found' });
    const ok = await bcrypt.compare(password || 'password', user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
    res.json({ token: sign(user, role), role, profile: user });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

module.exports = router;
