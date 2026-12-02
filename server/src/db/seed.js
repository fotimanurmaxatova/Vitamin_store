// Usage: npm run seed
// Adds sample products and (optionally) an admin account. Safe to run again:
// existing products (same name + brand) and the admin email are skipped.
//
// Admin account: set ADMIN_EMAIL and ADMIN_PASSWORD in the environment.
require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../config/db');

// Only vitamins, supplements and OTC items - no prescription medicines.
const PRODUCTS = [
    ['Vitamins', 'Vitamin D3 5000 IU, 120 softgels', 'Nature Made', 'Supports bone, teeth and immune health.', 14.5, 40, 'USA'],
    ['Vitamins', 'Vitamin C 1000 mg, 100 tablets', 'Nature Made', 'Daily antioxidant support.', 12.9, 35, 'USA'],
    ['Vitamins', 'Multivitamin for Women, 90 tablets', 'Centrum', 'Complete multivitamin with minerals.', 18.0, 25, 'USA'],
    ['Vitamins', 'B-Complex with Vitamin C, 100 capsules', 'NOW Foods', 'B vitamins for energy metabolism.', 13.4, 30, 'USA'],
    ['Supplements', 'Omega-3 Fish Oil 1200 mg, 180 softgels', 'Nordic Naturals', 'EPA and DHA for heart and brain health.', 32.0, 20, 'USA'],
    ['Supplements', 'Magnesium Glycinate 400 mg, 120 capsules', 'Doctor\'s Best', 'Highly absorbable magnesium.', 21.5, 18, 'USA'],
    ['Supplements', 'Collagen Peptides Powder, 450 g', 'Vital Proteins', 'Unflavored collagen for skin and joints.', 29.9, 4, 'USA'],
    ['Supplements', 'Probiotic 50 Billion CFU, 30 capsules', 'Garden of Life', 'Digestive and immune support.', 36.0, 12, 'USA'],
    ['OTC Medicines', 'Ibuprofen 200 mg, 100 tablets', 'Advil', 'Pain and fever relief.', 11.0, 50, 'USA'],
    ['OTC Medicines', 'Allergy Relief 10 mg, 90 tablets', 'Zyrtec', '24-hour allergy relief.', 24.0, 3, 'USA'],
    ['OTC Medicines', 'Antacid Chewable Tablets, 96 count', 'Tums', 'Fast heartburn relief.', 7.5, 45, 'USA'],
    ['Korean Skincare', 'Advanced Snail 96 Mucin Power Essence, 100 ml', 'COSRX', 'Hydrating essence for repair and glow.', 21.0, 30, 'Korea'],
    ['Korean Skincare', 'Water Sleeping Mask, 70 ml', 'Laneige', 'Overnight hydrating mask.', 27.0, 22, 'Korea'],
    ['Korean Skincare', 'Green Tea Seed Serum, 80 ml', 'Innisfree', 'Moisturizing serum with green tea.', 25.0, 15, 'Korea'],
    ['Korean Skincare', 'Relief Sun SPF50+ PA++++, 50 ml', 'Beauty of Joseon', 'Lightweight daily sunscreen.', 16.5, 40, 'Korea'],
    ['Korean Skincare', 'Heartleaf 77% Soothing Toner, 150 ml', 'Anua', 'Calming toner for sensitive skin.', 19.0, 28, 'Korea'],
    ['Korean Makeup', 'Water Tint, shade 02 Coral', 'Peripera', 'Long-lasting glossy lip tint.', 9.5, 60, 'Korea'],
    ['Korean Makeup', 'Cushion Foundation SPF50+, 15 g', 'Hera', 'Natural finish cushion foundation.', 38.0, 10, 'Korea'],
    ['Korean Makeup', 'Dive-in Tint, shade 05', 'Romand', 'Juicy lip tint with a glossy finish.', 10.5, 0, 'Korea']
];

(async () => {
    try {
        const categories = await pool.query('SELECT id, name FROM categories');
        const categoryId = Object.fromEntries(categories.rows.map((c) => [c.name, c.id]));

        let added = 0;
        for (const [cat, name, brand, description, price, stock, origin] of PRODUCTS) {
            if (!categoryId[cat]) throw new Error(`Category "${cat}" is missing - run npm run db:init first`);
            const result = await pool.query(
                `INSERT INTO products (category_id, name, brand, description, price, stock_quantity, origin_country)
                 SELECT $1::int, $2::varchar, $3::varchar, $4::text, $5::numeric, $6::int, $7::varchar
                 WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = $2 AND brand = $3)`,
                [categoryId[cat], name, brand, description, price, stock, origin]
            );
            added += result.rowCount;
        }
        console.log(`Products added: ${added}`);

        const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
        if (ADMIN_EMAIL && ADMIN_PASSWORD) {
            const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);
            const result = await pool.query(
                `INSERT INTO users (full_name, email, password_hash, role)
                 VALUES ('Store Admin', LOWER($1), $2, 'admin')
                 ON CONFLICT (email) DO UPDATE SET role = 'admin'
                 RETURNING id`,
                [ADMIN_EMAIL, hash]
            );
            console.log(`Admin account ready (user id ${result.rows[0].id})`);
        } else {
            console.log('ADMIN_EMAIL / ADMIN_PASSWORD not set - admin account skipped');
        }
    } catch (error) {
        console.error('Seed failed:', error.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
})();
