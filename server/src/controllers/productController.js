const pool = require('../config/db');
const HttpError = require('../utils/httpError');
const { getPagination, buildMeta } = require('../utils/pagination');

const COLUMNS = `p.id, p.category_id, c.name AS category_name, p.name, p.brand, p.description,
                 p.price, p.stock_quantity, p.origin_country, p.image_url, p.is_active, p.created_at`;

// Whitelist: user input only selects a key; it is never put into SQL directly.
const SORT_SQL = {
    newest: 'p.created_at DESC, p.id DESC',
    price_asc: 'p.price ASC, p.id ASC',
    price_desc: 'p.price DESC, p.id ASC',
    name: 'p.name ASC, p.id ASC'
};

const toProduct = (row) => ({ ...row, price: Number(row.price) });

// Shared by the public catalog and the admin list.
const listProducts = (includeInactive) => async (req, res, next) => {
    try {
        const { search, category_id, origin_country, min_price, max_price, sort } = req.query;
        const { page, limit, offset } = getPagination(req.query);

        const conditions = [];
        const params = [];
        // Every user-supplied value goes through a $n placeholder.
        const add = (sql, value) => {
            params.push(value);
            conditions.push(sql.replaceAll('?', `$${params.length}`)); // same value, possibly used twice
        };

        if (!includeInactive) conditions.push('p.is_active = TRUE');
        if (search) {
            const escaped = search.replace(/[\\%_]/g, '\\$&');
            add('(p.name ILIKE ? OR p.brand ILIKE ?)', `%${escaped}%`);
        }
        if (category_id) add('p.category_id = ?', Number(category_id));
        if (origin_country) add('p.origin_country = ?', origin_country);
        if (min_price) add('p.price >= ?', Number(min_price));
        if (max_price) add('p.price <= ?', Number(max_price));

        const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
        const orderBy = SORT_SQL[sort] || SORT_SQL.newest;

        const countResult = await pool.query(
            `SELECT COUNT(*) FROM products p ${where}`, params
        );
        const total = Number(countResult.rows[0].count);

        const dataResult = await pool.query(
            `SELECT ${COLUMNS}
             FROM products p JOIN categories c ON c.id = p.category_id
             ${where}
             ORDER BY ${orderBy}
             LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
            [...params, limit, offset]
        );

        res.json({
            status: 'success',
            data: dataResult.rows.map(toProduct),
            pagination: buildMeta(page, limit, total)
        });
    } catch (error) { next(error); }
};

const getOne = async (req, res, next) => {
    try {
        const result = await pool.query(
            `SELECT ${COLUMNS} FROM products p JOIN categories c ON c.id = p.category_id
             WHERE p.id = $1 AND p.is_active = TRUE`,
            [req.params.id]
        );
        if (result.rows.length === 0) throw new HttpError(404, 'Product not found');
        res.json({ status: 'success', data: toProduct(result.rows[0]) });
    } catch (error) { next(error); }
};

const create = async (req, res, next) => {
    try {
        const b = req.body;
        const result = await pool.query(
            `INSERT INTO products
                (category_id, name, brand, description, price, stock_quantity, origin_country, image_url, is_active)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
             RETURNING id`,
            [b.category_id, b.name, b.brand || null, b.description || null, b.price,
                b.stock_quantity ?? 0, b.origin_country || null, b.image_url || null,
                b.is_active ?? true]
        );
        const created = await pool.query(
            `SELECT ${COLUMNS} FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = $1`,
            [result.rows[0].id]
        );
        res.status(201).json({ status: 'success', data: toProduct(created.rows[0]) });
    } catch (error) {
        if (error.code === '23503') return next(new HttpError(400, 'category_id does not exist'));
        next(error);
    }
};

const FIELDS = ['category_id', 'name', 'brand', 'description', 'price',
    'stock_quantity', 'origin_country', 'image_url', 'is_active'];

// Partial update: only fields present in the body are changed.
const update = async (req, res, next) => {
    try {
        const sets = [];
        const params = [];
        for (const field of FIELDS) {
            if (Object.prototype.hasOwnProperty.call(req.body, field)) {
                params.push(req.body[field] === '' ? null : req.body[field]);
                sets.push(`${field} = $${params.length}`); // column names come from the FIELDS whitelist
            }
        }
        if (sets.length === 0) throw new HttpError(400, 'No updatable fields were provided');

        params.push(req.params.id);
        const result = await pool.query(
            `UPDATE products SET ${sets.join(', ')} WHERE id = $${params.length} RETURNING id`,
            params
        );
        if (result.rows.length === 0) throw new HttpError(404, 'Product not found');

        const updated = await pool.query(
            `SELECT ${COLUMNS} FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = $1`,
            [req.params.id]
        );
        res.json({ status: 'success', data: toProduct(updated.rows[0]) });
    } catch (error) {
        if (error.code === '23503') return next(new HttpError(400, 'category_id does not exist'));
        next(error);
    }
};

// Products that appear in past orders are archived (is_active = false) instead
// of deleted, so order history keeps its meaning.
const remove = async (req, res, next) => {
    try {
        const used = await pool.query(
            'SELECT 1 FROM order_items WHERE product_id = $1 LIMIT 1', [req.params.id]
        );
        if (used.rows.length > 0) {
            const archived = await pool.query(
                'UPDATE products SET is_active = FALSE WHERE id = $1 RETURNING id', [req.params.id]
            );
            if (archived.rows.length === 0) throw new HttpError(404, 'Product not found');
            return res.json({
                status: 'success',
                archived: true,
                message: 'Product has order history, so it was archived instead of deleted'
            });
        }
        const result = await pool.query('DELETE FROM products WHERE id = $1 RETURNING id', [req.params.id]);
        if (result.rows.length === 0) throw new HttpError(404, 'Product not found');
        res.json({ status: 'success', archived: false, message: 'Product deleted' });
    } catch (error) { next(error); }
};

module.exports = {
    listPublic: listProducts(false),
    listAdmin: listProducts(true),
    getOne, create, update, remove
};
