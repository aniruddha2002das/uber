'use strict';

jest.mock('../shared/redis-client', () => ({ getClient: jest.fn(() => ({})) }));
jest.mock('../shared/geo-service', () => ({
  updateDriverLocation: jest.fn().mockResolvedValue(1),
}));

const { handler } = require('./handler');
const { updateDriverLocation } = require('../shared/geo-service');

describe('POST /driver/location', () => {
  const validBody = { driverId: 'drv-001', lat: 37.7749, lng: -122.4194 };

  it('returns 200 and calls updateDriverLocation for valid input', async () => {
    const res = await handler({ body: JSON.stringify(validBody) });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body)).toEqual({ status: 'ok', driverId: 'drv-001' });
    expect(updateDriverLocation).toHaveBeenCalledWith({}, validBody);
  });

  it('returns 400 when body is not valid JSON', async () => {
    const res = await handler({ body: 'not-json' });
    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body).error).toMatch(/Invalid JSON/);
  });

  it('returns 400 when driverId is missing', async () => {
    const res = await handler({ body: JSON.stringify({ lat: 37.77, lng: -122.41 }) });
    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body).error).toMatch(/driverId/);
  });

  it('returns 400 when driverId contains invalid characters', async () => {
    const res = await handler({ body: JSON.stringify({ driverId: 'drv 001!', lat: 37.77, lng: -122.41 }) });
    expect(res.statusCode).toBe(400);
  });

  it('returns 400 when lat is out of range', async () => {
    const res = await handler({ body: JSON.stringify({ driverId: 'drv-001', lat: 999, lng: -122.41 }) });
    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body).error).toMatch(/lat/);
  });

  it('returns 400 when lng is out of range', async () => {
    const res = await handler({ body: JSON.stringify({ driverId: 'drv-001', lat: 37.77, lng: 200 }) });
    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body).error).toMatch(/lng/);
  });

  it('handles missing body gracefully', async () => {
    const res = await handler({});
    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body).error).toMatch(/driverId/);
  });
});
