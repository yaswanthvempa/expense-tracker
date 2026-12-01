const { Pool } = require('pg');
const env = require('./env');

const baseConfig = env.db.connectionString
  ? {
      connectionString: env.db.connectionString,
      ssl: env.db.ssl ? { rejectUnauthorized: false } : false,
    }
  : {
      host: env.db.host,
      port: env.db.port,
      database: env.db.database,
      user: env.db.user,
      password: env.db.password,
      options: `-c search_path=${env.db.schema},public`,
      ssl: env.db.ssl ? { rejectUnauthorized: false } : false,
    };

// Create a PostgreSQL connection pool using credentials from .env or DATABASE_URL
const pool = new Pool({
  ...baseConfig,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 8000,
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err.message);
});

/**
 * Run a single parameterized SQL query.
 * @param {string} text - SQL query with $1, $2 placeholders
 * @param {Array} params - Parameter values bound safely by pg
 */
async function query(text, params = []) {
  return pool.query(text, params);
}

/**
 * Acquire a dedicated client for multi-statement database transactions.
 */
async function getClient() {
  const client = await pool.connect();
  await client.query(`SET search_path TO ${env.db.schema}, public`);
  return client;
}

/**
 * Verify database connectivity and schema presence at startup.
 */
async function testConnection() {
  const result = await pool.query('SELECT NOW() AS server_time, current_schema() AS active_schema');
  return result.rows[0];
}

module.exports = {
  pool,
  query,
  getClient,
  testConnection,
};
