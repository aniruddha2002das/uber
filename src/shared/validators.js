'use strict';

const { ValidationError } = require('./errors');

const DRIVER_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const MAX_RADIUS_KM = 50;

function validateDriverLocation({ driverId, lat, lng }) {
  if (!driverId || !DRIVER_ID_RE.test(driverId)) {
    throw new ValidationError('driverId must be a non-empty alphanumeric string (max 128 chars, a-z A-Z 0-9 _ -)');
  }
  validateLatLng(lat, lng);
}

function validateNearbySearch({ lat, lng, radius, unit, count }) {
  validateLatLng(lat, lng);

  if (typeof radius !== 'number' || isNaN(radius) || radius <= 0) {
    throw new ValidationError('radius must be a positive number');
  }

  const radiusKm = unit === 'm' ? radius / 1000 : radius;
  if (radiusKm > MAX_RADIUS_KM) {
    throw new ValidationError(`radius must not exceed ${MAX_RADIUS_KM} km`);
  }

  const validUnits = ['m', 'km', 'mi', 'ft'];
  if (unit && !validUnits.includes(unit)) {
    throw new ValidationError(`unit must be one of: ${validUnits.join(', ')}`);
  }

  if (typeof count !== 'number' || !Number.isInteger(count) || count < 1 || count > 100) {
    throw new ValidationError('count must be an integer between 1 and 100');
  }
}

function validateLatLng(lat, lng) {
  if (typeof lat !== 'number' || isNaN(lat) || lat < -90 || lat > 90) {
    throw new ValidationError('lat must be a number between -90 and 90');
  }
  if (typeof lng !== 'number' || isNaN(lng) || lng < -180 || lng > 180) {
    throw new ValidationError('lng must be a number between -180 and 180');
  }
}

module.exports = { validateDriverLocation, validateNearbySearch };
