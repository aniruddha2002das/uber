'use strict';

const Redis = require('ioredis');

let client = null;

function getClient() {
  if (client && client.status === 'ready') return client;

  const tlsOptions = process.env.REDIS_TLS === 'true' ? { tls: {} } : {};

  client = new Redis({
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_AUTH_TOKEN || undefined,
    ...tlsOptions,
    lazyConnect: true,
    maxRetriesPerRequest: 3,
    enableOfflineQueue: false,
    retryStrategy: (times) => Math.min(times * 100, 2000),
  });

  client.on('error', (err) => console.error('[Redis] connection error', err.message));

  return client;
}

function resetClient() {
  if (client) {
    client.disconnect();
    client = null;
  }
}

module.exports = { getClient, resetClient };
