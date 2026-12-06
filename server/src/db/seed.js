// Usage:
//   npm run seed                 -> add/update the Dia.Beauty catalog and the admin account
//   npm run seed -- --reset      -> also remove the old sample catalog (first time only)
//
// Safe to run again: categories are matched by slug, products by name + brand
// (existing products get their prices and texts updated, stock is kept).
// Admin account: set ADMIN_USERNAME, ADMIN_EMAIL and ADMIN_PASSWORD in the environment.
require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
// Neon puts an idle database to sleep; the first connection can time out while it wakes.
async function connectWithRetry(attempts = 4) {
    for (let i = 1; ; i += 1) {
        try {
            return await pool.connect();
        } catch (error) {
            if (i >= attempts) throw error;
            console.log(`Database not reachable yet (${error.message}), retrying ${i}/${attempts - 1}...`);
            await new Promise((r) => setTimeout(r, 3000 * i));
        }
    }
}

const { CATEGORY_EN, productEn, DEFAULT_SETTINGS_EN } = require('./catalog.en');
const { CATEGORIES, SECTION_OF, DEFAULT_SETTINGS, PRODUCTS, toUzs, USD_RATE, RATE_DATE } = require('./catalog');

const OLD_TO_NEW = {
    'Vitamins': 'vitamins', 'Supplements': 'vitamins', 'OTC Medicines': 'vitamins',
    'Korean Skincare': 'skincare', 'Korean Makeup': 'makeup'
};
const sectionId = (ids, p) => ids[SECTION_OF[p.sub] || p.sub];

// Moves every product of a removed subcategory to its top-level section and
// deletes subcategories that are no longer part of the catalogue.
const flattenCategories = async (client) => {
    const keep = CATEGORIES.map((c) => c[0]);
    await client.query(
        `UPDATE products p SET category_id = c.parent_id
         FROM categories c
         WHERE p.category_id = c.id AND c.parent_id IS NOT NULL AND NOT (c.slug = ANY($1::text[]))`,
        [keep]
    );
    const removed = await client.query(
        `DELETE FROM categories c
         WHERE c.slug IS NOT NULL AND NOT (c.slug = ANY($1::text[]))
         AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category_id = c.id)
         AND NOT EXISTS (SELECT 1 FROM categories k WHERE k.parent_id = c.id)`,
        [keep]
    );
    if (removed.rowCount) console.log(`Removed ${removed.rowCount} old subcategories`);
};

const upsertCategories = async (client) => {
    const ids = {};
    for (const [slug, name, description, parentSlug, sortOrder] of CATEGORIES) {
        const parentId = parentSlug ? ids[parentSlug] : null;
        const { rows } = await client.query(
            `INSERT INTO categories (slug, name, description, parent_id, sort_order)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (slug) DO UPDATE
                SET name = EXCLUDED.name, description = EXCLUDED.description,
                    parent_id = EXCLUDED.parent_id, sort_order = EXCLUDED.sort_order
             RETURNING id`,
            [slug, name, description, parentId, sortOrder]
        );
        ids[slug] = rows[0].id;
    }
    return ids;
};

// Removes the original demo products/categories (Nature Made, Advil, ...).
const resetOldCatalog = async (client, ids) => {
    const known = PRODUCTS.map((p) => `${p.brand}|${p.name}`);
    const old = await client.query(
        `SELECT p.id, c.name AS category,
                EXISTS (SELECT 1 FROM order_items oi WHERE oi.product_id = p.id) AS has_orders
         FROM products p JOIN categories c ON c.id = p.category_id
         WHERE NOT (p.brand || '|' || p.name = ANY($1::text[]))`,
        [known]
    );
    let deleted = 0; let archived = 0;
    for (const row of old.rows) {
        if (row.has_orders) {
            // Keep order history: archive and move under the new parent category.
            const target = ids[OLD_TO_NEW[row.category]] || ids.vitamins;
            await client.query('UPDATE products SET is_active = FALSE, category_id = $1 WHERE id = $2', [target, row.id]);
            archived += 1;
        } else {
            await client.query('DELETE FROM products WHERE id = $1', [row.id]);
            deleted += 1;
        }
    }
    const removed = await client.query(
        `DELETE FROM categories c WHERE c.slug IS NULL
         AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category_id = c.id)`
    );
    console.log(`Old catalog: ${deleted} deleted, ${archived} archived, ${removed.rowCount} categories removed`);
};

// English texts of one catalog product -> product_translations
const saveEnglish = async (client, productId, p) => {
    const en = productEn(p);
    if (!en) return;
    await client.query(
        `INSERT INTO product_translations
            (product_id, lang, description, benefits, usage_instructions, storage_conditions, shelf_life, volume)
         VALUES ($1, 'en', $2, $3, $4, $5, $6, $7)
         ON CONFLICT (product_id, lang) DO UPDATE SET description = EXCLUDED.description,
            benefits = EXCLUDED.benefits, usage_instructions = EXCLUDED.usage_instructions,
            storage_conditions = EXCLUDED.storage_conditions, shelf_life = EXCLUDED.shelf_life,
            volume = EXCLUDED.volume`,
        [productId, en.description, en.benefits, en.usage_instructions, en.storage_conditions, en.shelf_life, en.volume]
    );
};

const upsertCategoryEnglish = async (client) => {
    for (const [slug, [name, description]] of Object.entries(CATEGORY_EN)) {
        await client.query(
            `INSERT INTO category_translations (category_id, lang, name, description)
             SELECT id, 'en', $2, $3 FROM categories WHERE slug = $1
             ON CONFLICT (category_id, lang) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description`,
            [slug, name, description]
        );
    }
};

const upsertProducts = async (client, ids) => {
    let added = 0; let updated = 0;
    for (const p of PRODUCTS) {
        const values = [
            sectionId(ids, p), p.name, p.brand, p.benefits, toUzs(p.usd), toUzs(p.compareUsd),
            p.origin, p.image || null, Boolean(p.bestseller), Boolean(p.isNew),
            p.usage, p.benefits, p.storage, p.shelf, p.volume || null
        ];
        const existing = await client.query('SELECT id FROM products WHERE name = $1 AND brand = $2', [p.name, p.brand]);
        if (existing.rows.length) {
            // Flags (bestseller/new) and stock are left alone: the admin may have changed them.
            await client.query(
                `UPDATE products SET category_id = $1, description = $2, price = $3, compare_at_price = $4,
                    origin_country = $5,
                    -- the shop's own photos (/assets/...) always win; links from brand sites only fill gaps
                    image_url = CASE WHEN $6 LIKE '/assets/%' THEN $6 ELSE COALESCE(image_url, $6) END,
                    usage_instructions = $7,
                    benefits = $8, storage_conditions = $9, shelf_life = $10, volume = $11
                 WHERE id = $12`,
                [sectionId(ids, p), p.benefits, toUzs(p.usd), toUzs(p.compareUsd), p.origin, p.image || null,
                    p.usage, p.benefits, p.storage, p.shelf, p.volume || null, existing.rows[0].id]
            );
            await saveEnglish(client, existing.rows[0].id, p);
            updated += 1;
        } else {
            await client.query(
                `INSERT INTO products (category_id, name, brand, description, price, compare_at_price,
                    origin_country, image_url, is_bestseller, is_new, usage_instructions, benefits,
                    storage_conditions, shelf_life, volume, stock_quantity)
                 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15, 10) RETURNING id`,
                values
            ).then(async ({ rows }) => saveEnglish(client, rows[0].id, p));
            added += 1;
        }
    }
    console.log(`Products: ${added} added, ${updated} updated (1 USD = ${USD_RATE} so'm, ${RATE_DATE})`);
};

const upsertAdmin = async (client) => {
    const { ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_USERNAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
        console.log('ADMIN_USERNAME / ADMIN_EMAIL / ADMIN_PASSWORD not set - admin account skipped');
        return;
    }
    const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);
    // The username may already belong to an account someone registered on the site:
    // that account is promoted to admin instead of creating a clashing second one.
    const find = async (sql, value) => (await client.query(sql, [value])).rows[0]?.id;
    const byUsername = await find('SELECT id FROM users WHERE LOWER(username) = LOWER($1)', ADMIN_USERNAME);
    const byEmail = await find('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', ADMIN_EMAIL);
    let rows;
    if (byUsername) {
        // keep the account's own email if ADMIN_EMAIL is already used by another account
        const setEmail = !byEmail || byEmail === byUsername;
        ({ rows } = await client.query(
            `UPDATE users SET role = 'admin', password_hash = $2${setEmail ? ', email = LOWER($3)' : ''}
             WHERE id = $1 RETURNING id`,
            setEmail ? [byUsername, hash, ADMIN_EMAIL] : [byUsername, hash]
        ));
    } else if (byEmail) {
        ({ rows } = await client.query(
            `UPDATE users SET role = 'admin', username = LOWER($2), password_hash = $3 WHERE id = $1 RETURNING id`,
            [byEmail, ADMIN_USERNAME, hash]
        ));
    } else {
        ({ rows } = await client.query(
            `INSERT INTO users (full_name, username, email, password_hash, role)
             VALUES ('Dia.Beauty Admin', LOWER($1), LOWER($2), $3, 'admin') RETURNING id`,
            [ADMIN_USERNAME, ADMIN_EMAIL, hash]
        ));
    }
    console.log(`Admin account ready: username "${ADMIN_USERNAME.toLowerCase()}" (user id ${rows[0].id})`);
};

(async () => {
    let client;
    try {
        client = await connectWithRetry();
        // a dropped connection becomes a normal error instead of crashing node
        client.on('error', (err) => console.error('Database connection lost:', err.message));
        await client.query('BEGIN');
        // first remove old subcategories (their names would clash with the new ones)
        await flattenCategories(client);
        const ids = await upsertCategories(client);
        if (process.argv.includes('--reset')) await resetOldCatalog(client, ids);
        await upsertProducts(client, ids);
        await upsertAdmin(client);
        // Upgrade the old one-line announcement to the three-part bar ("|" separates items)
        await client.query(
            `UPDATE site_settings SET value = $1
             WHERE key = 'announcement' AND value IN ('', 'O‘zbekiston bo‘ylab yetkazib beramiz')`,
            ['O‘zbekiston bo‘ylab yetkazib berish | Original mahsulotlar | Eng yaxshi versiyangiz uchun']
        );
        // Contact links: filled only where the admin has not set anything yet
        await upsertCategoryEnglish(client);
        for (const [key, value] of Object.entries({ ...DEFAULT_SETTINGS, ...DEFAULT_SETTINGS_EN })) {
            await client.query(
                `INSERT INTO site_settings (key, value) VALUES ($1, $2)
                 ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value WHERE site_settings.value = ''`,
                [key, value]
            );
        }
        await client.query('COMMIT');
    } catch (error) {
        if (client) await client.query('ROLLBACK').catch(() => {});
        console.error('Seed failed:', error.message);
        process.exitCode = 1;
    } finally {
        client?.release();
        await pool.end();
    }
})();
