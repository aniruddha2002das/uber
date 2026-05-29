'use strict';

const { getClient, resetClient } = require('../../src/shared/redis-client');

let client;
const GEO_KEY = 'drivers:locations';

// Known positions around San Francisco for deterministic distance assertions
const DRIVERS = [
  { driverId: 'sf-drv-001', lat: 37.7749,  lng: -122.4194 }, // center
  { driverId: 'sf-drv-002', lat: 37.7849,  lng: -122.4094 }, // ~1.4 km NE
  { driverId: 'sf-drv-003', lat: 37.6879,  lng: -122.4702 }, // ~10 km S
];

beforeAll(async () => {
  client = getClient();
  await client.connect();
  await client.del(GEO_KEY);

  for (const { driverId, lat, lng } of DRIVERS) {
    await client.geoadd(GEO_KEY, lng, lat, driverId);
  }
});

afterAll(async () => {
  await client.del(GEO_KEY);
  resetClient();
});

describe('proximity-search integration', () => {
  const { handler } = require('../../src/proximity-search/handler');

  it('returns drivers within 5 km of center', async () => {
    const res = await handler({
      queryStringParameters: { lat: '37.7749', lng: '-122.4194', radius: '5' },
    });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    const ids = body.drivers.map((d) => d.driverId);
    expect(ids).toContain('sf-drv-001');
    expect(ids).toContain('sf-drv-002');
    expect(ids).not.toContain('sf-drv-003');
  });

  it('returns drivers within 15 km — includes far driver', async () => {
    const res = await handler({
      queryStringParameters: { lat: '37.7749', lng: '-122.4194', radius: '15' },
    });
    const body = JSON.parse(res.body);
    const ids = body.drivers.map((d) => d.driverId);
    expect(ids).toContain('sf-drv-003');
  });

  it('results are sorted by distance ASC', async () => {
    const res = await handler({
      queryStringParameters: { lat: '37.7749', lng: '-122.4194', radius: '15' },
    });
    const body = JSON.parse(res.body);
    const distances = body.drivers.map((d) => d.distance);
    for (let i = 1; i < distances.length; i++) {
      expect(distances[i]).toBeGreaterThanOrEqual(distances[i - 1]);
    }
  });

  it('result includes distance, distanceUnit, and location', async () => {
    const res = await handler({
      queryStringParameters: { lat: '37.7749', lng: '-122.4194', radius: '5' },
    });
    const body = JSON.parse(res.body);
    const driver = body.drivers.find((d) => d.driverId === 'sf-drv-001');
    expect(driver.distance).toBeCloseTo(0, 1);
    expect(driver.distanceUnit).toBe('km');
    expect(driver.location.lat).toBeCloseTo(37.7749, 3);
    expect(driver.location.lng).toBeCloseTo(-122.4194, 3);
  });

  it('returns empty array when no drivers are nearby', async () => {
    const res = await handler({
      queryStringParameters: { lat: '0', lng: '0', radius: '1' },
    });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body)).toEqual({ drivers: [], total: 0 });
  });
});
