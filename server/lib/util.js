const crypto = require('crypto');

function haversineDistanceKm(a, b) {
  const toRad = (x) => (x * Math.PI) / 180;
  const R = 6371; // km
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return R * c;
}

function priceEstimate(vehicleType, distanceKm) {
  const base = {
    bike: 15,
    auto: 20,
    car: 25,
    car_ac: 28,
    sedan: 30,
    car_xl: 35,
  }[vehicleType] || 25;
  return Math.round(base * distanceKm + 40); // simple formula
}

function etaMinutes(distanceKm) {
  return Math.max(2, Math.round((distanceKm / 30) * 60)); // avg 30km/h
}

function generateRideNumber() {
  return `RIDE-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Date.now().toString().slice(-5)}`;
}

function generateOtp() {
  return ('' + Math.floor(100000 + Math.random() * 900000));
}

function minutesFromNow(min) {
  return new Date(Date.now() + min * 60000);
}

module.exports = { haversineDistanceKm, priceEstimate, etaMinutes, generateRideNumber, generateOtp, minutesFromNow };
