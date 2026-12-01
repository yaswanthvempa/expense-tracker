const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');

/**
 * Runs database/schema.sql (and optionally database/seed.sql with --seed)
 * against the configured PostgreSQL database (local or cloud DATABASE_URL).
 */
async function main() {
  const shouldSeed = process.argv.includes('--seed');
  const schemaPath = path.resolve(__dirname, '../../../database/schema.sql');
  const seedPath = path.resolve(__dirname, '../../../database/seed.sql');

  try {
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    console.log('Applying database/schema.sql...');
    await pool.query(schemaSql);
    console.log('Schema and tables verified.');

    if (shouldSeed) {
      const seedSql = fs.readFileSync(seedPath, 'utf8');
      console.log('Applying database/seed.sql...');
      await pool.query(seedSql);
      console.log('Sample seed data applied.');
    }
  } catch (err) {
    console.error('Database initialization failed:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
