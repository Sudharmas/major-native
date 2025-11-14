const jwt = require('jsonwebtoken');
const config = require('../lib/config');

function auth(required = true) {
  return (req, res, next) => {
    const hdr = req.headers.authorization || '';
    const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : null;
    if (!token) {
      if (!required) return next();
      return res.status(401).json({ error: 'Missing token' });
    }
    try {
      const payload = jwt.verify(token, config.JWT_SECRET);
      req.auth = payload; // { id, role }
      next();
    } catch (e) {
      if (!required) return next();
      res.status(401).json({ error: 'Invalid token' });
    }
  };
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.auth || req.auth.role !== role) return res.status(403).json({ error: 'Forbidden' });
    next();
  };
}

module.exports = { auth, requireRole };
