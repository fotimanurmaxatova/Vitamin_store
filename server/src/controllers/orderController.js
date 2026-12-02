const pool = require('../config/db');
const HttpError = require('../utils/httpError');
const { getPagination, buildMeta } = require('../utils/pagination');

// Allowed status transitions (a finished or cancelled order cannot change).
const TRANSITIONS = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['shipped', 'cancelled'],
    shipped: ['delivered'],
    delivered: [],
    cancelled: []
};

const toOrder = (row) => ({ ...row, total_amount: Number(row.total_amount) });

// Loads the line items for a list of orders in one query.
const attachItems = async (db, orders) => {
    if (orders.length === 0) return orders;
    const ids = orders.map((o) => o.id);
    const items = await db.query(
        `SELECT oi.order_id, oi.product_id, p.name AS product_name, oi.quantity, oi.unit_price
         FROM order_items oi JOIN products p ON p.id = oi.product_id
         WHERE oi.order_id = ANY($1::int[])
         ORDER BY oi.id`,
        [ids]
    );
    return orders.map((order) => ({
        ...toOrder(order),
        items: items.rows
            .filter((i) => i.order_id === order.id)
            .map((i) => ({
                product_id: i.product_id,
                product_name: i.product_name,
                quantity: i.quantity,
                unit_price: Number(i.unit_price),
                line_total: Math.round(Number(i.unit_price) * i.quantity * 100) / 100
            }))
    }));
};

// POST /api/orders
// All steps run in ONE transaction: either the whole order is stored and the
// stock is reduced, or nothing changes (ROLLBACK).
const create = async (req, res, next) => {
    const { shipping_address, contact_phone } = req.body;

    // Merge duplicate product ids, e.g. [{1,2},{1,3}] -> {1: 5}
    const wanted = new Map();
    for (const item of req.body.items) {
        wanted.set(item.product_id, (wanted.get(item.product_id) || 0) + item.quantity);
    }
    const productIds = [...wanted.keys()].sort((a, b) => a - b);

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // Lock the product rows (in id order, to avoid deadlocks) so two
        // customers cannot buy the last item at the same time.
        const products = await client.query(
            `SELECT id, name, price, stock_quantity, is_active
             FROM products WHERE id = ANY($1::int[]) ORDER BY id FOR UPDATE`,
            [productIds]
        );
        const byId = new Map(products.rows.map((p) => [p.id, p]));

        const problems = [];
        for (const id of productIds) {
            const product = byId.get(id);
            const qty = wanted.get(id);
            if (!product || !product.is_active) {
                problems.push({ product_id: id, message: 'Product is not available' });
            } else if (product.stock_quantity < qty) {
                problems.push({
                    product_id: id,
                    message: `Only ${product.stock_quantity} in stock for "${product.name}"`
                });
            }
        }
        if (problems.length > 0) {
            throw new HttpError(409, 'Some items cannot be ordered', problems);
        }

        const order = await client.query(
            `INSERT INTO orders (user_id, status, total_amount, shipping_address, contact_phone)
             VALUES ($1, 'pending', 0, $2, $3) RETURNING id`,
            [req.user.id, shipping_address, contact_phone]
        );
        const orderId = order.rows[0].id;

        for (const id of productIds) {
            const qty = wanted.get(id);
            // The price is read from the database - never trusted from the client.
            await client.query(
                `INSERT INTO order_items (order_id, product_id, quantity, unit_price)
                 VALUES ($1, $2, $3, $4)`,
                [orderId, id, qty, byId.get(id).price]
            );
            await client.query(
                'UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2',
                [qty, id]
            );
        }

        // Exact decimal total computed by PostgreSQL.
        await client.query(
            `UPDATE orders SET total_amount =
                (SELECT COALESCE(SUM(quantity * unit_price), 0) FROM order_items WHERE order_id = $1)
             WHERE id = $1`,
            [orderId]
        );

        await client.query('COMMIT');

        const created = await pool.query('SELECT * FROM orders WHERE id = $1', [orderId]);
        const [full] = await attachItems(pool, created.rows);
        res.status(201).json({ status: 'success', message: 'Order placed', data: full });
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        next(error);
    } finally {
        client.release();
    }
};

// GET /api/orders  (the logged-in customer's own orders)
const listMine = async (req, res, next) => {
    try {
        const { page, limit, offset } = getPagination(req.query, 10);
        const total = Number((await pool.query(
            'SELECT COUNT(*) FROM orders WHERE user_id = $1', [req.user.id]
        )).rows[0].count);
        const orders = await pool.query(
            `SELECT * FROM orders WHERE user_id = $1
             ORDER BY created_at DESC, id DESC LIMIT $2 OFFSET $3`,
            [req.user.id, limit, offset]
        );
        res.json({
            status: 'success',
            data: await attachItems(pool, orders.rows),
            pagination: buildMeta(page, limit, total)
        });
    } catch (error) { next(error); }
};

// GET /api/orders/:id  (owner or admin)
const getOne = async (req, res, next) => {
    try {
        const result = await pool.query(
            `SELECT o.*, u.full_name AS customer_name, u.email AS customer_email
             FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = $1`,
            [req.params.id]
        );
        const order = result.rows[0];
        // Someone else's order looks exactly like a missing one (no ID probing).
        if (!order || (req.user.role !== 'admin' && order.user_id !== req.user.id)) {
            throw new HttpError(404, 'Order not found');
        }
        const [full] = await attachItems(pool, [order]);
        res.json({ status: 'success', data: full });
    } catch (error) { next(error); }
};

// Changes the status inside a transaction; cancelling puts the stock back.
const changeStatus = async (orderId, newStatus, actor) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const result = await client.query('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [orderId]);
        const order = result.rows[0];

        if (!order || (actor.role !== 'admin' && order.user_id !== actor.id)) {
            throw new HttpError(404, 'Order not found');
        }
        if (!TRANSITIONS[order.status].includes(newStatus)) {
            throw new HttpError(409, `An order that is "${order.status}" cannot become "${newStatus}"`);
        }

        if (newStatus === 'cancelled') {
            await client.query(
                `UPDATE products p SET stock_quantity = p.stock_quantity + oi.quantity
                 FROM order_items oi WHERE oi.order_id = $1 AND oi.product_id = p.id`,
                [orderId]
            );
        }
        await client.query('UPDATE orders SET status = $1 WHERE id = $2', [newStatus, orderId]);
        await client.query('COMMIT');
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
    } finally {
        client.release();
    }
};

// PATCH /api/orders/:id/status  (admin)
const updateStatus = async (req, res, next) => {
    try {
        await changeStatus(req.params.id, req.body.status, req.user);
        const result = await pool.query('SELECT * FROM orders WHERE id = $1', [req.params.id]);
        const [full] = await attachItems(pool, result.rows);
        res.json({ status: 'success', data: full });
    } catch (error) { next(error); }
};

// PATCH /api/orders/:id/cancel  (customer, own pending order only)
const cancelMine = async (req, res, next) => {
    try {
        const result = await pool.query('SELECT status, user_id FROM orders WHERE id = $1', [req.params.id]);
        const order = result.rows[0];
        if (!order || order.user_id !== req.user.id) throw new HttpError(404, 'Order not found');
        if (order.status !== 'pending') {
            throw new HttpError(409, 'Only pending orders can be cancelled');
        }
        await changeStatus(req.params.id, 'cancelled', req.user);
        const updated = await pool.query('SELECT * FROM orders WHERE id = $1', [req.params.id]);
        const [full] = await attachItems(pool, updated.rows);
        res.json({ status: 'success', data: full });
    } catch (error) { next(error); }
};

// GET /api/admin/orders
const listAll = async (req, res, next) => {
    try {
        const { page, limit, offset } = getPagination(req.query, 10);
        const params = [];
        let where = '';
        if (req.query.status) {
            params.push(req.query.status);
            where = 'WHERE o.status = $1';
        }
        const total = Number((await pool.query(
            `SELECT COUNT(*) FROM orders o ${where}`, params
        )).rows[0].count);
        const orders = await pool.query(
            `SELECT o.*, u.full_name AS customer_name, u.email AS customer_email
             FROM orders o JOIN users u ON u.id = o.user_id
             ${where}
             ORDER BY o.created_at DESC, o.id DESC
             LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
            [...params, limit, offset]
        );
        res.json({
            status: 'success',
            data: await attachItems(pool, orders.rows),
            pagination: buildMeta(page, limit, total)
        });
    } catch (error) { next(error); }
};

module.exports = { create, listMine, getOne, updateStatus, cancelMine, listAll };
