const { Pool } = require('pg');

// Neon (and most managed PostgreSQL providers) require TLS.
// DATABASE_URL normally contains sslmode=require; for a local database
// set DATABASE_SSL=false in .env.
const useSsl = process.env.DATABASE_SSL !== 'false' &&
    !/localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL || '');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: useSsl ? { rejectUnauthorized: true } : false,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 20000   // Neon may need a few seconds to wake up
});

pool.on('error', (err) => {
    console.error('Unexpected PostgreSQL pool error', err.message);
});

module.exports = pool;
