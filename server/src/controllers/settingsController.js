const pool = require('../config/db');
const { SETTING_KEYS } = require('../middleware/validators');

const readAll = async () => {
    const result = await pool.query('SELECT key, value FROM site_settings WHERE key = ANY($1::text[])', [SETTING_KEYS]);
    const data = Object.fromEntries(SETTING_KEYS.map((k) => [k, '']));
    result.rows.forEach((r) => { data[r.key] = r.value; });
    return data;
};

// GET /api/settings - public: contacts, announcement bar, delivery text
const get = async (req, res, next) => {
    try { res.json({ status: 'success', data: await readAll() }); } catch (error) { next(error); }
};

// PUT /api/admin/settings - admin: only whitelisted keys (checked by settingsRules)
const update = async (req, res, next) => {
    try {
        for (const key of SETTING_KEYS) {
            if (!Object.prototype.hasOwnProperty.call(req.body, key)) continue;
            let value = String(req.body[key]).trim();
            if (['telegram_username', 'telegram_channel', 'instagram'].includes(key)) value = value.replace(/^@/, '');
            await pool.query(
                `INSERT INTO site_settings (key, value, updated_at) VALUES ($1, $2, NOW())
                 ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
                [key, value]
            );
        }
        res.json({ status: 'success', data: await readAll() });
    } catch (error) { next(error); }
};

module.exports = { get, update };
