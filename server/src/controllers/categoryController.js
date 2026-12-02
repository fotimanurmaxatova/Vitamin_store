const pool = require('../config/db');
const HttpError = require('../utils/httpError');

const list = async (req, res, next) => {
    try {
        const result = await pool.query(
            `SELECT c.id, c.name, c.description,
                    COUNT(p.id) FILTER (WHERE p.is_active) AS product_count
             FROM categories c
             LEFT JOIN products p ON p.category_id = c.id
             GROUP BY c.id
             ORDER BY c.name`
        );
        const data = result.rows.map((r) => ({ ...r, product_count: Number(r.product_count) }));
        res.json({ status: 'success', data });
    } catch (error) { next(error); }
};

const getOne = async (req, res, next) => {
    try {
        const result = await pool.query(
            'SELECT id, name, description FROM categories WHERE id = $1', [req.params.id]
        );
        if (result.rows.length === 0) throw new HttpError(404, 'Category not found');
        res.json({ status: 'success', data: result.rows[0] });
    } catch (error) { next(error); }
};

const create = async (req, res, next) => {
    try {
        const { name, description } = req.body;
        const result = await pool.query(
            'INSERT INTO categories (name, description) VALUES ($1, $2) RETURNING id, name, description',
            [name, description || null]
        );
        res.status(201).json({ status: 'success', data: result.rows[0] });
    } catch (error) {
        if (error.code === '23505') return next(new HttpError(409, 'A category with this name already exists'));
        next(error);
    }
};

const update = async (req, res, next) => {
    try {
        const { name, description } = req.body;
        const result = await pool.query(
            `UPDATE categories SET name = $1, description = $2
             WHERE id = $3 RETURNING id, name, description`,
            [name, description || null, req.params.id]
        );
        if (result.rows.length === 0) throw new HttpError(404, 'Category not found');
        res.json({ status: 'success', data: result.rows[0] });
    } catch (error) {
        if (error.code === '23505') return next(new HttpError(409, 'A category with this name already exists'));
        next(error);
    }
};

const remove = async (req, res, next) => {
    try {
        const result = await pool.query('DELETE FROM categories WHERE id = $1 RETURNING id', [req.params.id]);
        if (result.rows.length === 0) throw new HttpError(404, 'Category not found');
        res.json({ status: 'success', message: 'Category deleted' });
    } catch (error) {
        // products.category_id references this row (foreign key)
        if (error.code === '23503') {
            return next(new HttpError(409, 'Category has products and cannot be deleted'));
        }
        next(error);
    }
};

module.exports = { list, getOne, create, update, remove };
