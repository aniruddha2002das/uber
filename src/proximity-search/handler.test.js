'use strict';

jest.mock('../shared/redis-client', () => ({ getClient: jest.fn(() => ({})) }));

const mockDrivers = [
  { driverId: 'drv-001', distance: 1.23, distanceUnit: 'km', location: { lat: 37.7749, lng: -122.4194 } },
];

jest.mock('../shared/geo-service', () => ({
  findNearbyDrivers: jest.fn().mockResolvedValue(mockDrivers),
}));

const { handler } = require('./handler');
const { findNearbyDrivers } = require('../shared/geo-service');

describe('GET /drivers/nearby', () => {
  const validQuery = { lat: '37.77', lng: '-122.41', radius: '5', unit: 'km', count: '20' };

  it('returns 200 with nearby drivers for valid query', async () => {
    const res = await handler({ queryStringParameters: validQuery });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.drivers).toEqual(mockDrivers);
    expect(body.total).toBe(1);
  });

  it('uses default radius of 5 km and count of 20 when not provided', async () => {
    await handler({ queryStringParameters: { lat: '37.77', lng: '-122.41' } });
    expect(findNearbyDrivers).toHaveBeenCalledWith(
      {},
      expect.objectContaining({ radius: 5, count: 20, unit: 'km' })
    );
  });

  it('returns 400 when lat is missing', async () => {
    const res = await handler({ queryStringParameters: { lng: '-122.41' } });
    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body).error).toMatch(/lat/);
  });

  it('returns 400 when lat is not a number', async () => {
    const res = await handler({ queryStringParameters: { lat: 'abc', lng: '-122.41' } });
    expect(res.statusCode).toBe(400);
  });

  it('returns 400 when radius exceeds 50 km', async () => {
    const res = await handler({ queryStringParameters: { lat: '37.77', lng: '-122.41', radius: '100' } });
    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body).error).toMatch(/radius/);
  });

  it('returns 400 for invalid unit', async () => {
    const res = await handler({ queryStringParameters: { lat: '37.77', lng: '-122.41', unit: 'parsec' } });
    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body).error).toMatch(/unit/);
  });

  it('handles missing queryStringParameters gracefully', async () => {
    const res = await handler({});
    expect(res.statusCode).toBe(400);
  });

  it('returns empty drivers array when no drivers found', async () => {
    findNearbyDrivers.mockResolvedValueOnce([]);
    const res = await handler({ queryStringParameters: validQuery });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body)).toEqual({ drivers: [], total: 0 });
  });
});
