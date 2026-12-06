const pool = require('../config/db');
const HttpError = require('../utils/httpError');
const { detectCardType } = require('../middleware/validators');

const MAX_CARDS = 5;
const COLUMNS = 'id, holder_name, card_type, last4, expiry_month, expiry_year, balance, created_at';
const toCard = (row) => ({ ...row, balance: Number(row.balance) });

// GET /api/cards - the logged-in customer's cards
const list = async (req, res, next) => {
    try {
        const result = await pool.query(
            `SELECT ${COLUMNS} FROM payment_cards WHERE user_id = $1 ORDER BY created_at DESC, id DESC`,
            [req.user.id]
        );
        res.json({ status: 'success', data: result.rows.map(toCard) });
    } catch (error) { next(error); }
};

// POST /api/cards - the full number is validated (format + Luhn) and then thrown
// away: only the card type and last four digits are stored. CVV is never stored.
const create = async (req, res, next) => {
    try {
        const { card_number: number, holder_name: holder, expiry, balance } = req.body;
        const count = await pool.query('SELECT COUNT(*)::int AS n FROM payment_cards WHERE user_id = $1', [req.user.id]);
        if (count.rows[0].n >= MAX_CARDS) throw new HttpError(409, `You can add at most ${MAX_CARDS} cards`);

        const [mm, yy] = expiry.split('/').map(Number);
        const result = await pool.query(
            `INSERT INTO payment_cards (user_id, holder_name, card_type, last4, expiry_month, expiry_year, balance)
             VALUES ($1, UPPER($2), $3, $4, $5, $6, $7) RETURNING ${COLUMNS}`,
            [req.user.id, holder, detectCardType(number), number.slice(-4), mm, 2000 + yy, balance]
        );
        res.status(201).json({ status: 'success', data: toCard(result.rows[0]) });
    } catch (error) { next(error); }
};

// PATCH /api/cards/:id/top-up - add money to the simulated balance
const topUp = async (req, res, next) => {
    try {
        const result = await pool.query(
            `UPDATE payment_cards SET balance = balance + $1
             WHERE id = $2 AND user_id = $3 AND balance + $1 <= 1000000000
             RETURNING ${COLUMNS}`,
            [req.body.amount, req.params.id, req.user.id]
        );
        if (result.rows.length === 0) {
            const exists = await pool.query('SELECT 1 FROM payment_cards WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
            if (exists.rows.length === 0) throw new HttpError(404, 'Card not found');
            throw new HttpError(400, 'Balance cannot exceed 1 000 000 000');
        }
        res.json({ status: 'success', data: toCard(result.rows[0]) });
    } catch (error) { next(error); }
};

// DELETE /api/cards/:id - past orders keep their history (orders.card_id becomes NULL)
const remove = async (req, res, next) => {
    try {
        const result = await pool.query(
            'DELETE FROM payment_cards WHERE id = $1 AND user_id = $2 RETURNING id', [req.params.id, req.user.id]
        );
        if (result.rows.length === 0) throw new HttpError(404, 'Card not found');
        res.json({ status: 'success', message: 'Card removed' });
    } catch (error) { next(error); }
};

module.exports = { list, create, topUp, remove };
