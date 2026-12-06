require('dotenv').config();

// Fail fast if required configuration is missing.
const required = ['DATABASE_URL', 'JWT_SECRET'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
    console.error(`Missing required environment variables: ${missing.join(', ')}`);
    process.exit(1);
}

const app = require('./app');
const pool = require('./config/db');

const PORT = process.env.PORT || 3000;

// Warns at start-up when the database has not been upgraded to the current
// schema (e.g. new code, old database), instead of failing later with a 500.
const checkSchema = async () => {
    try {
        const { rows } = await pool.query(
            `SELECT
                EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'default_address') AS users_ok,
                to_regclass('public.payment_cards') IS NOT NULL AS cards_ok,
                to_regclass('public.contact_messages') IS NOT NULL AS messages_ok`
        );
        const r = rows[0];
        if (!r.users_ok || !r.cards_ok || !r.messages_ok) {
            console.warn('\n*** The database schema is out of date. Stop the server and run:  npm run db:init  then  npm run seed ***\n');
        }
    } catch (error) {
        console.warn(`Could not check the database schema: ${error.message}`);
    }
};

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    checkSchema();
});
