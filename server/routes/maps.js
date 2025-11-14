const express = require('express');
const axios = require('axios');
const config = require('../lib/config');

const router = express.Router();

router.get('/key', (_req, res) => {
  res.json({ MAPQUEST_API_KEY: config.MAPQUEST_API_KEY });
});

// Proxy MapQuest Autosuggest
router.get('/autosuggest', async (req, res) => {
  try {
    const { q, lat, lng } = req.query;
    const location = lat && lng ? `${lat},${lng}` : '';
    const url = `https://www.mapquestapi.com/search/v4/place?key=${config.MAPQUEST_API_KEY}&q=${encodeURIComponent(
      q || ''
    )}&location=${encodeURIComponent(location)}&limit=5`;
    const r = await axios.get(url);
    res.json(r.data);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

module.exports = router;
