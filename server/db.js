
const { Pool, types } = require('pg');
const fs = require('node:fs');
const path = require('node:path');

// Preserve PostgreSQL timestamp values
types.setTypeParser(1114, (value) =>
  value.replace(' ', 'T')
);

if (!process.env.DATABASE_URL) {
  console.warn('DATABASE_URL is not set.');
}

// Read the Supabase SSL certificate
const ca = fs.readFileSync(
  path.join(__dirname, 'certs', 'supabase-ca.crt'),
  'utf8'
);

// Connect securely to Supabase PostgreSQL
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    ca: ca,
    rejectUnauthorized: true
  },
  max: 1,
  connectionTimeoutMillis: 8000,
  idleTimeoutMillis: 10000
});

module.exports = { pool };
