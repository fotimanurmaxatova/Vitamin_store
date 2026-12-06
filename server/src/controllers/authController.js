const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

// Hash of a random string, used to keep login timing similar when the
// username does not exist (prevents user enumeration through response time).
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

const conflictBody = (field) => ({
    status: 'error',
    message: field === 'username' ? 'Username is already taken' : 'Email is already registered',
    errors: [{ field, message: field === 'username' ? 'Username is already taken' : 'Email is already registered' }]
});

const register = async (req, res, next) => {
    try {
        const { full_name, username, email, password, phone } = req.body;

        const existingUser = await pool.query(
            'SELECT LOWER(username) = $1 AS same_username FROM users WHERE email = $2 OR LOWER(username) = $1',
            [username, email]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json(conflictBody(existingUser.rows[0].same_username ? 'username' : 'email'));
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const result = await pool.query(
            `INSERT INTO users (full_name, username, email, password_hash, phone)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, full_name, username, email, phone, role, created_at`,
            [full_name, username, email, passwordHash, phone]
        );

        res.status(201).json({
            status: 'success',
            message: 'Registration successful',
            user: result.rows[0]
        });
    } catch (error) {
        // Two simultaneous registrations can both pass the check above;
        // the UNIQUE constraints are the real guarantee.
        if (error.code === '23505') {
            return res.status(409).json(conflictBody(/username/.test(error.constraint) ? 'username' : 'email'));
        }
        next(error);
    }
};

const login = async (req, res, next) => {
    try {
        const { username, password } = req.body;

        const result = await pool.query(
            'SELECT id, full_name, username, email, password_hash, role FROM users WHERE LOWER(username) = $1',
            [username]
        );

        if (result.rows.length === 0) {
            await bcrypt.compare(password, DUMMY_HASH);
            return res.status(401).json({
                status: 'error',
                message: 'Invalid username or password'
            });
        }

        const user = result.rows[0];
        const isPasswordValid = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                status: 'error',
                message: 'Invalid username or password'
            });
        }

        const token = jwt.sign(
            { id: user.id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
        );

        res.json({
            status: 'success',
            message: 'Login successful',
            token,
            user: {
                id: user.id,
                full_name: user.full_name,
                username: user.username,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        next(error);
    }
};

const getMe = async (req, res, next) => {
    try {
        const result = await pool.query(
            `SELECT id, full_name, username, email, phone, role, created_at
             FROM users
             WHERE id = $1`,
            [req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'User not found'
            });
        }

        res.json({
            status: 'success',
            user: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};

// PATCH /api/auth/me - customers may change their name and phone
const updateMe = async (req, res, next) => {
    try {
        const { full_name: fullName, phone } = req.body;
        const result = await pool.query(
            `UPDATE users SET full_name = COALESCE($1, full_name), phone = COALESCE($2, phone)
             WHERE id = $3
             RETURNING id, full_name, username, email, phone, role, created_at`,
            [fullName ?? null, phone ?? null, req.user.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ status: 'error', message: 'User not found' });
        }
        res.json({ status: 'success', user: result.rows[0] });
    } catch (error) {
        next(error);
    }
};

module.exports = { register, login, getMe, updateMe };
