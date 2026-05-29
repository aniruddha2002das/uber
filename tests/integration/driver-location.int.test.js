'use strict';

const { getClient, resetClient } = require('../../src/shared/redis-client');

let client;

beforeAll(async () => {
  client = getClient();
  await client.connect();
  await client.del(process.env.REDIS_GEO_KEY || 'drivers:locations');
});

afterAll(async () => {
  await client.del(process.env.REDIS_GEO_KEY || 'drivers:locations');
  resetClient();
});

describe('driver-location integration', () => {
  it('stores a driver position and retrieves it with GEOPOS', async () => {
    const { handler } = require('../../src/driver-location/handler');

    const res = await handler({
      body: JSON.stringify({ driverId: 'int-drv-001', lat: 37.7749, lng: -122.4194 }),
    });
    expect(res.statusCode).toBe(200);

    const [[lng, lat]] = await client.geopos('drivers:locations', 'int-drv-001');
    expect(parseFloat(lat)).toBeCloseTo(37.7749, 3);
    expect(parseFloat(lng)).toBeCloseTo(-122.4194, 3);
  });

  it('updates driver position on subsequent call', async () => {
    const { handler } = require('../../src/driver-location/handler');

    await handler({
      body: JSON.stringify({ driverId: 'int-drv-002', lat: 40.7128, lng: -74.006 }),
    });
    await handler({
      body: JSON.stringify({ driverId: 'int-drv-002', lat: 40.72, lng: -74.01 }),
    });

    const [[lng, lat]] = await client.geopos('drivers:locations', 'int-drv-002');
    expect(parseFloat(lat)).toBeCloseTo(40.72, 2);
    expect(parseFloat(lng)).toBeCloseTo(-74.01, 2);
  });
});
