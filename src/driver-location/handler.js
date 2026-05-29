'use strict';

const { getClient } = require('../shared/redis-client');
const { updateDriverLocation } = require('../shared/geo-service');
const { validateDriverLocation } = require('../shared/validators');
const { buildResponse, ValidationError } = require('../shared/errors');

exports.handler = async (event) => {
  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return buildResponse(400, { error: 'Invalid JSON body' });
  }

  try {
    validateDriverLocation(body);
  } catch (err) {
    if (err instanceof ValidationError) {
      return buildResponse(400, { error: err.message });
    }
    throw err;
  }

  const client = getClient();
  await updateDriverLocation(client, body);

  return buildResponse(200, { status: 'ok', driverId: body.driverId });
};
