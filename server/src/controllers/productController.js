const pool = require('../config/db');
const HttpError = require('../utils/httpError');
const { getPagination, buildMeta } = require('../utils/pagination');

const COLUMNS = `p.id, p.category_id, c.name AS category_name, c.slug AS category_slug,
                 pc.id AS parent_category_id, pc.name AS parent_category_name, pc.slug AS parent_category_slug,
                 p.name, p.brand, p.description, p.price, p.compare_at_price, p.stock_quantity,
                 p.origin_country, p.image_url, p.is_active, p.is_bestseller, p.is_new, p.volume,
                 p.usage_instructions, p.benefits, p.storage_conditions, p.shelf_life, p.created_at`;

// Products always join their category and (optional) parent category.
const FROM = `products p
              JOIN categories c ON c.id = p.category_id
              LEFT JOIN categories pc ON pc.id = c.parent_id`;

// Units sold in non-cancelled orders, used by sort=popular.
const SOLD_SQL = `(SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi
                   JOIN orders o ON o.id = oi.order_id AND o.status <> 'cancelled'
                   WHERE oi.product_id = p.id)`;

// Whitelist: user input only selects a key; it is never put into SQL directly.
const SORT_SQL = {
    newest: 'p.created_at DESC, p.id DESC',
    price_asc: 'p.price ASC, p.id ASC',
    price_desc: 'p.price DESC, p.id ASC',
    name: 'p.name ASC, p.id ASC',
    popular: `${SOLD_SQL} DESC, p.is_bestseller DESC, p.created_at DESC, p.id DESC`
};

const toProduct = (row) => ({
    ...row,
    price: Number(row.price),
    compare_at_price: row.compare_at_price === null ? null : Number(row.compare_at_price)
});

// Shared by the public catalog and the admin list.
const listProducts = (includeInactive) => async (req, res, next) => {
    try {
        const { search, category_id, category, brand, origin_country, min_price, max_price, sort } = req.query;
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
            add('(p.name ILIKE ? OR p.brand ILIKE ? OR c.name ILIKE ? OR pc.name ILIKE ?)', `%${escaped}%`);
        }
        // A parent category also matches the products of its child categories.
        if (category_id) add('(c.id = ? OR c.parent_id = ?)', Number(category_id));
        if (category) {
            // one or more slugs; a parent slug also matches its subcategories
            add('(c.slug = ANY(?::text[]) OR pc.slug = ANY(?::text[]))', category.split(','));
        }
        if (brand) {
            const brands = brand.split(',').map((b) => b.trim().toLowerCase()).filter(Boolean).slice(0, 30);
            if (brands.length) add('LOWER(p.brand) = ANY(?::text[])', brands);
        }
        if (req.query.in_stock === 'true') conditions.push('p.stock_quantity > 0');
        if (req.query.on_sale === 'true') conditions.push('p.compare_at_price IS NOT NULL');
        if (req.query.bestseller === 'true') conditions.push('p.is_bestseller = TRUE');
        if (req.query.is_new === 'true') conditions.push('p.is_new = TRUE');
        if (origin_country) add('p.origin_country = ?', origin_country);
        if (min_price) add('p.price >= ?', Number(min_price));
        if (max_price) add('p.price <= ?', Number(max_price));

        const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
        const orderBy = SORT_SQL[sort] || SORT_SQL.newest;

        const countResult = await pool.query(
            `SELECT COUNT(*) FROM ${FROM} ${where}`, params
        );
        const total = Number(countResult.rows[0].count);

        const dataResult = await pool.query(
            `SELECT ${COLUMNS}
             FROM ${FROM}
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

// Public: only active products. Admin: archived ones too, so they can be edited.
const findOne = (includeInactive) => async (req, res, next) => {
    try {
        const result = await pool.query(
            `SELECT ${COLUMNS} FROM ${FROM} WHERE p.id = $1${includeInactive ? '' : ' AND p.is_active = TRUE'}`,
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
                (category_id, name, brand, description, price, stock_quantity, origin_country, image_url,
                 is_active, compare_at_price, is_bestseller, is_new, usage_instructions, benefits,
                 storage_conditions, shelf_life, volume)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
             RETURNING id`,
            [b.category_id, b.name, b.brand || null, b.description || null, b.price,
                b.stock_quantity ?? 0, b.origin_country || null, b.image_url || null,
                b.is_active ?? true, b.compare_at_price ?? null, b.is_bestseller ?? false, b.is_new ?? false,
                b.usage_instructions || null, b.benefits || null, b.storage_conditions || null,
                b.shelf_life || null, b.volume || null]
        );
        const created = await pool.query(
            `SELECT ${COLUMNS} FROM ${FROM} WHERE p.id = $1`,
            [result.rows[0].id]
        );
        res.status(201).json({ status: 'success', data: toProduct(created.rows[0]) });
    } catch (error) {
        if (error.code === '23503') return next(new HttpError(400, 'category_id does not exist'));
        if (error.code === '23514') return next(new HttpError(400, 'compare_at_price must be greater than price'));
        next(error);
    }
};

const FIELDS = ['category_id', 'name', 'brand', 'description', 'price',
    'stock_quantity', 'origin_country', 'image_url', 'is_active', 'compare_at_price',
    'is_bestseller', 'is_new', 'usage_instructions', 'benefits', 'storage_conditions',
    'shelf_life', 'volume'];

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
            `SELECT ${COLUMNS} FROM ${FROM} WHERE p.id = $1`,
            [req.params.id]
        );
        res.json({ status: 'success', data: toProduct(updated.rows[0]) });
    } catch (error) {
        if (error.code === '23503') return next(new HttpError(400, 'category_id does not exist'));
        if (error.code === '23514') return next(new HttpError(400, 'compare_at_price must be greater than price'));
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

// GET /api/products/brands?category=skincare - brand filter options with counts
const brands = async (req, res, next) => {
    try {
        const params = [];
        let where = 'WHERE p.is_active = TRUE AND p.brand IS NOT NULL';
        if (req.query.category) {
            params.push(req.query.category.split(','));
            where += ' AND (c.slug = ANY($1::text[]) OR pc.slug = ANY($1::text[]))';
        }
        const result = await pool.query(
            `SELECT p.brand AS name, COUNT(*)::int AS product_count
             FROM ${FROM} ${where}
             GROUP BY p.brand ORDER BY p.brand`,
            params
        );
        res.json({ status: 'success', data: result.rows });
    } catch (error) { next(error); }
};

module.exports = {
    brands,
    listPublic: listProducts(false),
    listAdmin: listProducts(true),
    getOne: findOne(false),
    getOneAdmin: findOne(true),
    create, update, remove
};
