'use strict';

const { getClient } = require('../shared/redis-client');
const { findNearbyDrivers } = require('../shared/geo-service');
const { validateNearbySearch } = require('../shared/validators');
const { buildResponse, ValidationError } = require('../shared/errors');

exports.handler = async (event) => {
  const q = event.queryStringParameters || {};

  const params = {
    lat:    parseFloat(q.lat),
    lng:    parseFloat(q.lng),
    radius: parseFloat(q.radius || '5'),
    unit:   q.unit || 'km',
    count:  parseInt(q.count || '20', 10),
  };

  try {
    validateNearbySearch(params);
  } catch (err) {
    if (err instanceof ValidationError) {
      return buildResponse(400, { error: err.message });
    }
    throw err;
  }

  const client = getClient();
  const drivers = await findNearbyDrivers(client, params);

  return buildResponse(200, { drivers, total: drivers.length });
};
