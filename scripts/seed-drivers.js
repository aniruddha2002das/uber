'use strict';

require('dotenv').config({ path: '.env' });

const { getClient, resetClient } = require('../src/shared/redis-client');

// Starting positions around San Francisco
const DRIVERS = [
  { driverId: 'drv-001', lat: 37.7749,  lng: -122.4194 },
  { driverId: 'drv-002', lat: 37.7849,  lng: -122.4094 },
  { driverId: 'drv-003', lat: 37.7649,  lng: -122.4294 },
  { driverId: 'drv-004', lat: 37.7800,  lng: -122.4150 },
  { driverId: 'drv-005', lat: 37.7700,  lng: -122.4250 },
  { driverId: 'drv-006', lat: 37.7900,  lng: -122.4050 },
  { driverId: 'drv-007', lat: 37.7600,  lng: -122.4350 },
  { driverId: 'drv-008', lat: 37.7820,  lng: -122.4180 },
  { driverId: 'drv-009', lat: 37.7680,  lng: -122.4220 },
  { driverId: 'drv-010', lat: 37.7760,  lng: -122.4140 },
];

const INTERVAL_MS = 2000; // emit every 2 seconds
const MAX_DRIFT   = 0.0005; // ~50 metre jitter per tick

// Small random walk: nudge lat/lng by a tiny amount each tick
function nudge(value) {
  return value + (Math.random() - 0.5) * 2 * MAX_DRIFT;
}

async function run() {
  const client = getClient();
  await client.connect();

  const GEO_KEY = process.env.REDIS_GEO_KEY || 'drivers:locations';

  // Seed initial positions
  for (const driver of DRIVERS) {
    await client.geoadd(GEO_KEY, driver.lng, driver.lat, driver.driverId);
  }
  console.log(`Seeded ${DRIVERS.length} drivers. Emitting location updates every ${INTERVAL_MS}ms...\nPress Ctrl+C to stop.\n`);

  // Continuously update positions
  const interval = setInterval(async () => {
    const updates = [];

    for (const driver of DRIVERS) {
      driver.lat = nudge(driver.lat);
      driver.lng = nudge(driver.lng);
      await client.geoadd(GEO_KEY, driver.lng, driver.lat, driver.driverId);
      updates.push(`  ${driver.driverId} → (${driver.lat.toFixed(6)}, ${driver.lng.toFixed(6)})`);
    }

    console.log(`[${new Date().toISOString()}] Updated ${DRIVERS.length} drivers:`);
    updates.forEach((line) => console.log(line));
    console.log();
  }, INTERVAL_MS);

  // Graceful shutdown on Ctrl+C
  process.on('SIGINT', () => {
    console.log('\nStopping...');
    clearInterval(interval);
    resetClient();
    process.exit(0);
  });
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
