const pool = require('../config/db');

const LOW_STOCK_THRESHOLD = 5;

// GET /api/admin/stats - numbers for the admin dashboard
const stats = async (req, res, next) => {
    try {
        const [revenue, byStatus, products, lowStock, topProducts, customers] = await Promise.all([
            pool.query(`SELECT COALESCE(SUM(total_amount), 0) AS revenue, COUNT(*) AS orders
                        FROM orders WHERE status <> 'cancelled'`),
            pool.query('SELECT status, COUNT(*) AS count FROM orders GROUP BY status'),
            pool.query('SELECT COUNT(*) FROM products WHERE is_active'),
            pool.query(
                `SELECT id, name, stock_quantity FROM products
                 WHERE is_active AND stock_quantity <= $1
                 ORDER BY stock_quantity ASC, name ASC LIMIT 10`,
                [LOW_STOCK_THRESHOLD]
            ),
            pool.query(
                `SELECT p.id, p.name, SUM(oi.quantity) AS units_sold,
                        SUM(oi.quantity * oi.unit_price) AS revenue
                 FROM order_items oi
                 JOIN orders o ON o.id = oi.order_id AND o.status <> 'cancelled'
                 JOIN products p ON p.id = oi.product_id
                 GROUP BY p.id ORDER BY units_sold DESC LIMIT 5`
            ),
            pool.query("SELECT COUNT(*) FROM users WHERE role = 'customer'")
        ]);

        const ordersByStatus = {};
        byStatus.rows.forEach((r) => { ordersByStatus[r.status] = Number(r.count); });

        res.json({
            status: 'success',
            data: {
                total_revenue: Number(revenue.rows[0].revenue),
                total_orders: Number(revenue.rows[0].orders),
                orders_by_status: ordersByStatus,
                active_products: Number(products.rows[0].count),
                total_customers: Number(customers.rows[0].count),
                low_stock_threshold: LOW_STOCK_THRESHOLD,
                low_stock: lowStock.rows,
                top_products: topProducts.rows.map((r) => ({
                    id: r.id, name: r.name,
                    units_sold: Number(r.units_sold), revenue: Number(r.revenue)
                }))
            }
        });
    } catch (error) { next(error); }
};

module.exports = { stats };
