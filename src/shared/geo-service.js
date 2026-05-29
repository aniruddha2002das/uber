'use strict';

const GEO_KEY = () => process.env.REDIS_GEO_KEY || 'drivers:locations';

// Redis stores coordinates as (longitude, latitude) — opposite of the common (lat, lng) convention.

async function updateDriverLocation(client, { driverId, lat, lng }) {
  return client.geoadd(GEO_KEY(), lng, lat, driverId);
}

async function findNearbyDrivers(client, { lat, lng, radius, unit = 'km', count = 20 }) {
  const results = await client.georadius(
    GEO_KEY(),
    lng, lat,
    radius, unit,
    'WITHCOORD', 'WITHDIST',
    'COUNT', count,
    'ASC'
  );

  return results.map(([driverId, distance, [driverLng, driverLat]]) => ({
    driverId,
    distance: parseFloat(distance),
    distanceUnit: unit,
    location: {
      lat: parseFloat(driverLat),
      lng: parseFloat(driverLng),
    },
  }));
}

async function removeDriver(client, driverId) {
  return client.zrem(GEO_KEY(), driverId);
}

module.exports = { updateDriverLocation, findNearbyDrivers, removeDriver };
