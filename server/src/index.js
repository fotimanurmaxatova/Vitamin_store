require('dotenv').config();

const express = require('express');

const pool = require('./config/db');

const app = express();

app.use(express.json());

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
});

const PORT = process.env.PORT || 3000;

app.get('/api/db-health', async (req, res) => {
    try {
        const result = await pool.query('SELECT NOW() AS server_time');

        res.json({
            status: 'connected',
            database: 'Neon PostgreSQL',
            serverTime: result.rows[0].server_time
        });
    } catch (error) {
        console.error('Database error:', error.message);

        res.status(500).json({
            status: 'error',
            message: 'Database connection failed'
        });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
