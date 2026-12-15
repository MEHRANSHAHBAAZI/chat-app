require('dotenv').config({ path: '../.env' });

const { Client } = require('pg');

const MAX_CONNECTION_ATTEMPTS = 30;
const RETRY_DELAY_MS = 2000;
const RETRYABLE_ERROR_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'ENOTFOUND',
  'ETIMEDOUT',
  '57P03',
]);

function quoteIdentifier(identifier) {
  return `"${identifier.replace(/"/g, '""')}"`;
}

async function connectWithRetry(connectionString) {
  for (let attempt = 1; attempt <= MAX_CONNECTION_ATTEMPTS; attempt += 1) {
    const client = new Client({ connectionString });

    try {
      await client.connect();
      return client;
    } catch (error) {
      if (
        !RETRYABLE_ERROR_CODES.has(error.code) ||
        attempt === MAX_CONNECTION_ATTEMPTS
      ) {
        throw error;
      }

      console.warn(
        `PostgreSQL is not ready; retrying connection (${attempt}/${MAX_CONNECTION_ATTEMPTS}).`,
      );
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }

  throw new Error('Unable to connect to PostgreSQL.');
}

async function ensureDatabase() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL must be set before starting the service.');
  }

  const targetUrl = new URL(databaseUrl);
  if (!['postgres:', 'postgresql:'].includes(targetUrl.protocol)) {
    throw new Error('DATABASE_URL must use the postgres or postgresql protocol.');
  }

  const databaseName = decodeURIComponent(targetUrl.pathname.slice(1));
  if (!databaseName) {
    throw new Error('DATABASE_URL must include a target database name.');
  }

  const adminUrl = new URL(targetUrl);
  adminUrl.pathname = '/postgres';

  const client = await connectWithRetry(adminUrl.toString());
  try {
    const result = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [databaseName],
    );

    if (result.rowCount === 0) {
      try {
        await client.query(`CREATE DATABASE ${quoteIdentifier(databaseName)}`);
        console.log(`Created PostgreSQL database "${databaseName}".`);
      } catch (error) {
        if (!['42P04', '23505'].includes(error.code)) {
          throw error;
        }

        const concurrentCreation = await client.query(
          'SELECT 1 FROM pg_database WHERE datname = $1',
          [databaseName],
        );
        if (concurrentCreation.rowCount === 0) {
          throw error;
        }
      }
    }
  } finally {
    await client.end();
  }
}

ensureDatabase().catch((error) => {
  console.error('Failed to ensure the PostgreSQL database exists:', error);
  process.exitCode = 1;
});
