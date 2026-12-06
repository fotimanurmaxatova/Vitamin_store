const pool = require('../config/db');
const HttpError = require('../utils/httpError');

// GET /api/wishlist - saved products (only active ones)
const list = async (req, res, next) => {
    try {
        const result = await pool.query(
            `SELECT p.id, p.name, p.brand, p.price, p.compare_at_price, p.image_url, p.stock_quantity, w.created_at AS saved_at
             FROM wishlist_items w JOIN products p ON p.id = w.product_id
             WHERE w.user_id = $1 AND p.is_active
             ORDER BY w.created_at DESC`,
            [req.user.id]
        );
        const data = result.rows.map((r) => ({
            ...r, price: Number(r.price), compare_at_price: r.compare_at_price === null ? null : Number(r.compare_at_price)
        }));
        res.json({ status: 'success', data });
    } catch (error) { next(error); }
};

// PUT /api/wishlist/:id - idempotent add
const add = async (req, res, next) => {
    try {
        await pool.query(
            `INSERT INTO wishlist_items (user_id, product_id)
             SELECT $1, id FROM products WHERE id = $2 AND is_active
             ON CONFLICT DO NOTHING`,
            [req.user.id, req.params.id]
        );
        const saved = await pool.query('SELECT 1 FROM wishlist_items WHERE user_id = $1 AND product_id = $2', [req.user.id, req.params.id]);
        if (saved.rows.length === 0) throw new HttpError(404, 'Product not found');
        res.json({ status: 'success', message: 'Saved to wishlist' });
    } catch (error) { next(error); }
};

// DELETE /api/wishlist/:id
const remove = async (req, res, next) => {
    try {
        await pool.query('DELETE FROM wishlist_items WHERE user_id = $1 AND product_id = $2', [req.user.id, req.params.id]);
        res.json({ status: 'success', message: 'Removed from wishlist' });
    } catch (error) { next(error); }
};

module.exports = { list, add, remove };
