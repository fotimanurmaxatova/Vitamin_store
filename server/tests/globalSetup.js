// Runs once before all tests: applies the schema to the TEST database.
// Tests NEVER touch DATABASE_URL, so the real (Neon) data is safe.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

module.exports = async () => {
    const url = process.env.TEST_DATABASE_URL;
    if (!url) {
        throw new Error('Set TEST_DATABASE_URL to a separate test database before running tests');
    }
    if (url === process.env.DATABASE_URL) {
        throw new Error('TEST_DATABASE_URL must differ from DATABASE_URL');
    }
    const pool = new Pool({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : undefined });
    const sql = fs.readFileSync(path.join(__dirname, '..', 'src', 'db', 'schema.sql'), 'utf8');
    await pool.query(sql);
    await pool.end();
};
