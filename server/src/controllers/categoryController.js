const pool = require('../config/db');
const HttpError = require('../utils/httpError');

const { langOf } = require('../utils/lang');

const SELECT = `c.id, c.name, c.slug, c.description, c.parent_id, c.sort_order`;
// English visitors get the English name/description when there is one.
const SELECT_EN = `c.id, COALESCE(ct.name, c.name) AS name, c.slug, COALESCE(ct.description, c.description) AS description,
                   c.parent_id, c.sort_order`;
const JOIN_EN = "LEFT JOIN category_translations ct ON ct.category_id = c.id AND ct.lang = 'en'";

// GET /api/categories            -> flat list (each row has parent_id)
// GET /api/categories?tree=true  -> top-level categories with a `children` array
// product_count of a parent includes the products of its children.
const list = async (req, res, next) => {
    try {
        const en = langOf(req) === 'en';
        res.vary('Accept-Language');
        const result = await pool.query(
            `SELECT ${en ? SELECT_EN : SELECT},
                    (SELECT COUNT(*) FROM products p
                     JOIN categories pc ON pc.id = p.category_id
                     WHERE p.is_active AND (pc.id = c.id OR pc.parent_id = c.id)) AS product_count
             FROM categories c ${en ? JOIN_EN : ''}
             ORDER BY c.parent_id NULLS FIRST, c.sort_order, c.name`
        );
        const rows = result.rows.map((r) => ({ ...r, product_count: Number(r.product_count) }));
        if (req.query.tree !== 'true') return res.json({ status: 'success', data: rows });

        const tops = rows.filter((r) => r.parent_id === null).map((r) => ({ ...r, children: [] }));
        const byId = new Map(tops.map((t) => [t.id, t]));
        rows.filter((r) => r.parent_id !== null).forEach((r) => byId.get(r.parent_id)?.children.push(r));
        res.json({ status: 'success', data: tops });
    } catch (error) { next(error); }
};

const getOne = async (req, res, next) => {
    try {
        const result = await pool.query(`SELECT ${SELECT} FROM categories c WHERE c.id = $1`, [req.params.id]);
        if (result.rows.length === 0) throw new HttpError(404, 'Category not found');
        res.json({ status: 'success', data: result.rows[0] });
    } catch (error) { next(error); }
};

// Only two levels are allowed: a parent must itself be a top-level category.
const checkParent = async (parentId, selfId = null) => {
    if (!parentId) return;
    if (selfId && Number(parentId) === Number(selfId)) throw new HttpError(400, 'A category cannot be its own parent');
    const parent = await pool.query('SELECT parent_id FROM categories WHERE id = $1', [parentId]);
    if (parent.rows.length === 0) throw new HttpError(400, 'parent_id does not exist');
    if (parent.rows[0].parent_id !== null) throw new HttpError(400, 'Only two category levels are supported');
    if (selfId) {
        const kids = await pool.query('SELECT 1 FROM categories WHERE parent_id = $1 LIMIT 1', [selfId]);
        if (kids.rows.length) throw new HttpError(400, 'A category with subcategories cannot become a subcategory');
    }
};

const uniqueError = (error) => (error.code === '23505'
    ? new HttpError(409, /slug/.test(error.constraint || error.detail || '')
        ? 'A category with this slug already exists'
        : 'A category with this name already exists')
    : error);

const create = async (req, res, next) => {
    try {
        const { name, description, parent_id: parentId, slug, sort_order: sortOrder } = req.body;
        await checkParent(parentId);
        const result = await pool.query(
            `INSERT INTO categories (name, description, parent_id, slug, sort_order)
             VALUES ($1, $2, $3, $4, $5) RETURNING id, name, slug, description, parent_id, sort_order`,
            [name, description || null, parentId || null, slug || null, sortOrder ?? 0]
        );
        res.status(201).json({ status: 'success', data: result.rows[0] });
    } catch (error) { next(uniqueError(error)); }
};

const update = async (req, res, next) => {
    try {
        const { name, description, parent_id: parentId, slug, sort_order: sortOrder } = req.body;
        await checkParent(parentId, req.params.id);
        const result = await pool.query(
            `UPDATE categories SET name = $1, description = $2, parent_id = $3,
                    slug = COALESCE($4, slug), sort_order = COALESCE($5, sort_order)
             WHERE id = $6 RETURNING id, name, slug, description, parent_id, sort_order`,
            [name, description || null, parentId || null, slug || null, sortOrder ?? null, req.params.id]
        );
        if (result.rows.length === 0) throw new HttpError(404, 'Category not found');
        res.json({ status: 'success', data: result.rows[0] });
    } catch (error) { next(uniqueError(error)); }
};

const remove = async (req, res, next) => {
    try {
        const result = await pool.query('DELETE FROM categories WHERE id = $1 RETURNING id', [req.params.id]);
        if (result.rows.length === 0) throw new HttpError(404, 'Category not found');
        res.json({ status: 'success', message: 'Category deleted' });
    } catch (error) {
        // products.category_id or a child category references this row (foreign key)
        if (error.code === '23503') {
            return next(new HttpError(409, 'Category has products or subcategories and cannot be deleted'));
        }
        next(error);
    }
};

module.exports = { list, getOne, create, update, remove };
