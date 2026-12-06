const pool = require('../config/db');
const HttpError = require('../utils/httpError');

// POST /api/contact - anyone can send a question from the contact page
const create = async (req, res, next) => {
    try {
        const { name, contact, message } = req.body;
        const result = await pool.query(
            `INSERT INTO contact_messages (name, contact, message)
             VALUES ($1, $2, $3) RETURNING id, created_at`,
            [name, contact, message]
        );
        res.status(201).json({ status: 'success', data: result.rows[0] });
    } catch (error) { next(error); }
};

// GET /api/admin/messages - newest first
const list = async (req, res, next) => {
    try {
        const result = await pool.query(
            'SELECT id, name, contact, message, is_read, created_at FROM contact_messages ORDER BY created_at DESC, id DESC LIMIT 200'
        );
        res.json({ status: 'success', data: result.rows });
    } catch (error) { next(error); }
};

// PATCH /api/admin/messages/:id/read
const markRead = async (req, res, next) => {
    try {
        const result = await pool.query('UPDATE contact_messages SET is_read = TRUE WHERE id = $1 RETURNING id', [req.params.id]);
        if (result.rows.length === 0) throw new HttpError(404, 'Message not found');
        res.json({ status: 'success', message: 'Marked as read' });
    } catch (error) { next(error); }
};

// DELETE /api/admin/messages/:id
const remove = async (req, res, next) => {
    try {
        const result = await pool.query('DELETE FROM contact_messages WHERE id = $1 RETURNING id', [req.params.id]);
        if (result.rows.length === 0) throw new HttpError(404, 'Message not found');
        res.json({ status: 'success', message: 'Message deleted' });
    } catch (error) { next(error); }
};

module.exports = { create, list, markRead, remove };
