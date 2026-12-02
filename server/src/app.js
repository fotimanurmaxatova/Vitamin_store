const express = require('express');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const app = express();

app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
});

app.get('/api/db-health', async (req, res, next) => {
    try {
        const pool = require('./config/db');
        const result = await pool.query('SELECT NOW() AS server_time');

        res.json({
            status: 'connected',
            database: 'Neon PostgreSQL',
            serverTime: result.rows[0].server_time
        });
    } catch (error) {
        next(error);
    }
});

module.exports = app;
