const { body, param, query } = require('express-validator');

const idParam = param('id').isInt({ min: 1 }).withMessage('id must be a positive integer').toInt();

const ORIGINS = ['USA', 'Korea'];
const SORTS = ['newest', 'price_asc', 'price_desc', 'name', 'popular'];
const ORDER_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

const categoryRules = [
    body('name').trim().notEmpty().withMessage('Name is required')
        .isLength({ max: 100 }).withMessage('Name must not exceed 100 characters'),
    body('description').optional({ values: 'null' }).isString().withMessage('Description must be text')
        .isLength({ max: 1000 }).withMessage('Description must not exceed 1000 characters'),
    body('parent_id').optional({ values: 'null' }).isInt({ min: 1 }).withMessage('parent_id must be a positive integer').toInt(),
    body('slug').optional({ values: 'null' }).trim().matches(/^[a-z0-9-]{2,60}$/)
        .withMessage('slug may contain only lowercase letters, numbers and "-"'),
    body('sort_order').optional().isInt({ min: 0, max: 1000 }).withMessage('sort_order must be 0-1000').toInt()
];

// For create all required fields must be present; for update everything is optional.
const productRules = (isUpdate) => {
    const opt = (chain) => (isUpdate ? chain.optional() : chain);
    return [
        opt(body('name')).trim().notEmpty().withMessage('Name is required')
            .isLength({ max: 200 }).withMessage('Name must not exceed 200 characters'),
        opt(body('category_id')).isInt({ min: 1 }).withMessage('category_id must be a positive integer').toInt(),
        body('brand').optional({ values: 'null' }).isString().trim()
            .isLength({ max: 100 }).withMessage('Brand must not exceed 100 characters'),
        body('description').optional({ values: 'null' }).isString().isLength({ max: 5000 })
            .withMessage('Description must not exceed 5000 characters'),
        opt(body('price')).isFloat({ min: 0, max: 999999999 }).withMessage('Price must be a number >= 0').toFloat(),
        body('stock_quantity').optional().isInt({ min: 0, max: 1000000 })
            .withMessage('stock_quantity must be an integer >= 0').toInt(),
        body('origin_country').optional({ values: 'null' }).isIn(ORIGINS)
            .withMessage(`origin_country must be one of: ${ORIGINS.join(', ')}`),
        // a full http(s) link, or a photo stored with the site (/assets/images/...)
        body('image_url').optional({ values: 'falsy' }).isLength({ max: 500 })
            .custom((v) => /^\/assets\/images\/[\w./-]+\.(jpe?g|png|webp)$/i.test(v)
                || /^https?:\/\/[^\s]+$/i.test(v))
            .withMessage('image_url must be a valid http(s) URL or a /assets/images/ path'),
        body('is_active').optional().isBoolean().withMessage('is_active must be true or false').toBoolean(),
        body('is_bestseller').optional().isBoolean().withMessage('is_bestseller must be true or false').toBoolean(),
        body('is_new').optional().isBoolean().withMessage('is_new must be true or false').toBoolean(),
        body('compare_at_price').optional({ values: 'null' })
            .isFloat({ min: 0, max: 999999999 }).withMessage('compare_at_price must be a number >= 0').toFloat()
            .custom((value, { req }) => req.body.price === undefined || value > req.body.price)
            .withMessage('compare_at_price must be greater than price'),
        ...['usage_instructions', 'benefits', 'storage_conditions'].map((field) =>
            body(field).optional({ values: 'null' }).isString().isLength({ max: 3000 })
                .withMessage(`${field} must not exceed 3000 characters`)),
        body('shelf_life').optional({ values: 'null' }).isString().isLength({ max: 200 })
            .withMessage('shelf_life must not exceed 200 characters'),
        body('volume').optional({ values: 'null' }).isString().isLength({ max: 60 })
            .withMessage('volume must not exceed 60 characters'),
        // English texts (optional): { translations: { en: { description, ... } } }
        body('translations').optional().isObject().withMessage('translations must be an object')
            .custom((v) => Object.keys(v).every((k) => k === 'en')).withMessage('translations may only contain "en"'),
        body('translations.en').optional().isObject().withMessage('translations.en must be an object'),
        ...[['description', 5000], ['benefits', 3000], ['usage_instructions', 3000], ['storage_conditions', 3000],
            ['shelf_life', 200], ['volume', 60]].map(([field, max]) =>
            body(`translations.en.${field}`).optional({ values: 'null' }).isString().isLength({ max })
                .withMessage(`translations.en.${field} must be text up to ${max} characters`))
    ];
};

const productListRules = [
    query('page').optional().isInt({ min: 1 }).withMessage('page must be >= 1'),
    query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit must be between 1 and 50'),
    query('category_id').optional().isInt({ min: 1 }).withMessage('category_id must be a positive integer'),
    query('origin_country').optional().isIn(ORIGINS).withMessage(`origin_country must be one of: ${ORIGINS.join(', ')}`),
    query('min_price').optional().isFloat({ min: 0 }).withMessage('min_price must be >= 0'),
    query('max_price').optional().isFloat({ min: 0 }).withMessage('max_price must be >= 0'),
    query('sort').optional().isIn(SORTS).withMessage(`sort must be one of: ${SORTS.join(', ')}`),
    query('search').optional().isString().isLength({ max: 100 }).withMessage('search must not exceed 100 characters'),
    query('category').optional().matches(/^[a-z0-9-]{2,60}(,[a-z0-9-]{2,60}){0,19}$/)
        .withMessage('category must be one or more category slugs separated by commas'),
    query('brand').optional().isString().isLength({ max: 500 }).withMessage('brand list is too long'),
    ...['in_stock', 'on_sale', 'bestseller', 'is_new'].map((flag) =>
        query(flag).optional().isIn(['true', 'false']).withMessage(`${flag} must be true or false`))
];

const createOrderRules = [
    body('items').isArray({ min: 1, max: 50 }).withMessage('items must be an array with 1 to 50 entries'),
    body('items.*.product_id').isInt({ min: 1 }).withMessage('product_id must be a positive integer').toInt(),
    body('items.*.quantity').isInt({ min: 1, max: 100 }).withMessage('quantity must be between 1 and 100').toInt(),
    body('shipping_address').trim().notEmpty().withMessage('Shipping address is required')
        .isLength({ max: 500 }).withMessage('Shipping address must not exceed 500 characters'),
    body('contact_phone').trim().notEmpty().withMessage('Contact phone is required')
        .matches(/^[+\d][\d\s()-]{6,19}$/).withMessage('Contact phone is not a valid phone number'),
    body('region').optional({ values: 'falsy' }).trim().isLength({ max: 60 }).withMessage('Region must not exceed 60 characters'),
    body('city').optional({ values: 'falsy' }).trim().isLength({ max: 80 }).withMessage('City must not exceed 80 characters'),
    body('notes').optional({ values: 'falsy' }).trim().isLength({ max: 500 }).withMessage('Notes must not exceed 500 characters'),
    body('card_id').optional({ values: 'null' }).isInt({ min: 1 }).withMessage('card_id must be a positive integer').toInt()
];

// ---- simulated payment cards ----
// Luhn checksum: catches typos in a card number without contacting a bank.
const luhnValid = (digits) => {
    let sum = 0;
    for (let i = 0; i < digits.length; i += 1) {
        let d = Number(digits[digits.length - 1 - i]);
        if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
        sum += d;
    }
    return sum % 10 === 0;
};

// Uzcard 8600 / 5614, Humo 9860, Visa 4, Mastercard 51-55 / 2221-2720
const detectCardType = (digits) => {
    if (/^(8600|5614)/.test(digits)) return 'Uzcard';
    if (/^9860/.test(digits)) return 'Humo';
    if (/^4/.test(digits)) return 'Visa';
    if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)) return 'Mastercard';
    return null;
};

const MAX_BALANCE = 1000000000; // 1 mlrd so'm

const cardRules = [
    body('card_number').customSanitizer((v) => (typeof v === 'string' ? v.replace(/[\s-]/g, '') : ''))
        .matches(/^\d{16}$/).withMessage('Card number must have 16 digits').bail()
        .custom((v) => detectCardType(v) !== null).withMessage('Only Uzcard, Humo, Visa or Mastercard are accepted').bail()
        .custom((v) => luhnValid(v)).withMessage('Card number is not valid'),
    body('holder_name').trim().notEmpty().withMessage('Card holder name is required')
        .isLength({ max: 100 }).withMessage('Card holder name must not exceed 100 characters')
        .matches(/^[A-Za-z' .-]+$/).withMessage('Card holder name must be written in Latin letters'),
    body('expiry').trim().matches(/^(0[1-9]|1[0-2])\/\d{2}$/).withMessage('Expiry must be in MM/YY format').bail()
        .custom((v) => {
            const [mm, yy] = v.split('/').map(Number);
            const now = new Date();
            const endOfMonth = new Date(2000 + yy, mm, 0, 23, 59, 59);
            return endOfMonth >= now && 2000 + yy <= now.getFullYear() + 15;
        }).withMessage('Card is expired or the expiry date is not valid'),
    // CVV is required for Visa/Mastercard only; it is checked and then discarded (never stored).
    body('cvv').custom((v, { req }) => {
        const type = detectCardType(String(req.body.card_number || ''));
        if (type === 'Visa' || type === 'Mastercard') return /^\d{3}$/.test(String(v || ''));
        return true;
    }).withMessage('CVV must have 3 digits'),
    body('balance').isFloat({ min: 0, max: MAX_BALANCE }).withMessage('Balance must be between 0 and 1 000 000 000').toFloat()
];

const topUpRules = [
    body('amount').isFloat({ min: 1000, max: MAX_BALANCE }).withMessage('Amount must be between 1 000 and 1 000 000 000').toFloat()
];

// ---- site settings ----
const SETTING_KEYS = ['telegram_username', 'telegram_channel', 'instagram', 'phone', 'email', 'address',
    'working_hours', 'announcement', 'delivery_info', 'return_policy',
    // English versions shown to visitors who chose English
    'address_en', 'working_hours_en', 'announcement_en', 'delivery_info_en', 'return_policy_en'];
const settingsRules = [
    body().custom((b) => b && typeof b === 'object' && !Array.isArray(b)
        && Object.keys(b).length > 0 && Object.keys(b).every((k) => SETTING_KEYS.includes(k)))
        .withMessage(`Body must contain only: ${SETTING_KEYS.join(', ')}`),
    ...SETTING_KEYS.map((key) => body(key).optional().isString().isLength({ max: 2000 })
        .withMessage(`${key} must be text up to 2000 characters`)),
    body('telegram_username').optional({ values: 'falsy' }).trim()
        .matches(/^@?[A-Za-z0-9_]{5,32}$/).withMessage('Telegram username must look like @username'),
    body('instagram').optional({ values: 'falsy' }).trim()
        .matches(/^@?[A-Za-z0-9_.]{1,30}$/).withMessage('Instagram must look like @username'),
    body('phone').optional({ values: 'falsy' }).trim()
        .matches(/^\+?[\d\s()-]{7,20}$/).withMessage('Phone is not valid'),
    body('email').optional({ values: 'falsy' }).trim().isEmail().withMessage('Email is not valid'),
    body('telegram_channel').optional({ values: 'falsy' }).trim()
        .matches(/^@?[A-Za-z0-9_]{5,32}$/).withMessage('Telegram channel must look like @channel')
];

// Public contact form
const contactRules = [
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }).withMessage('Name must not exceed 100 characters'),
    body('contact').trim().notEmpty().withMessage('Phone or email is required').isLength({ max: 150 }).withMessage('Contact must not exceed 150 characters'),
    body('message').trim().isLength({ min: 5, max: 2000 }).withMessage('Message must be 5-2000 characters')
];

const profileRules = [
    body('full_name').optional().trim().notEmpty().withMessage('Full name is required')
        .isLength({ max: 100 }).withMessage('Full name must not exceed 100 characters'),
    body('phone').optional()
        .customSanitizer((v) => (typeof v === 'string' ? v.replace(/[\s()-]/g, '') : v))
        .matches(/^\+998\d{9}$/).withMessage('Phone must be in the format +998XXXXXXXXX'),
    // saved delivery address; an empty string clears the field
    body('default_region').optional({ values: 'null' }).isString().trim().isLength({ max: 60 })
        .withMessage('Region must not exceed 60 characters'),
    body('default_city').optional({ values: 'null' }).isString().trim().isLength({ max: 80 })
        .withMessage('City must not exceed 80 characters'),
    body('default_address').optional({ values: 'null' }).isString().trim().isLength({ max: 250 })
        .withMessage('Address must not exceed 250 characters')
];

const orderStatusRules = [
    body('status').isIn(ORDER_STATUSES).withMessage(`status must be one of: ${ORDER_STATUSES.join(', ')}`)
];

const orderListRules = [
    query('page').optional().isInt({ min: 1 }).withMessage('page must be >= 1'),
    query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit must be between 1 and 50'),
    query('status').optional().isIn(ORDER_STATUSES).withMessage(`status must be one of: ${ORDER_STATUSES.join(', ')}`)
];

module.exports = {
    idParam, categoryRules, productRules, productListRules,
    createOrderRules, orderStatusRules, orderListRules, ORDER_STATUSES,
    cardRules, topUpRules, settingsRules, profileRules, contactRules, SETTING_KEYS,
    luhnValid, detectCardType
};
