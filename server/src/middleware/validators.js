const { body, param, query } = require('express-validator');

const idParam = param('id').isInt({ min: 1 }).withMessage('id must be a positive integer').toInt();

const ORIGINS = ['USA', 'Korea'];
const SORTS = ['newest', 'price_asc', 'price_desc', 'name'];
const ORDER_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

const categoryRules = [
    body('name').trim().notEmpty().withMessage('Name is required')
        .isLength({ max: 100 }).withMessage('Name must not exceed 100 characters'),
    body('description').optional({ values: 'null' }).isString().withMessage('Description must be text')
        .isLength({ max: 1000 }).withMessage('Description must not exceed 1000 characters')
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
        opt(body('price')).isFloat({ min: 0, max: 99999999 }).withMessage('Price must be a number >= 0').toFloat(),
        body('stock_quantity').optional().isInt({ min: 0, max: 1000000 })
            .withMessage('stock_quantity must be an integer >= 0').toInt(),
        body('origin_country').optional({ values: 'null' }).isIn(ORIGINS)
            .withMessage(`origin_country must be one of: ${ORIGINS.join(', ')}`),
        body('image_url').optional({ values: 'falsy' }).isURL({ protocols: ['http', 'https'], require_protocol: true })
            .withMessage('image_url must be a valid http(s) URL').isLength({ max: 500 }),
        body('is_active').optional().isBoolean().withMessage('is_active must be true or false').toBoolean()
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
    query('search').optional().isString().isLength({ max: 100 }).withMessage('search must not exceed 100 characters')
];

const createOrderRules = [
    body('items').isArray({ min: 1, max: 50 }).withMessage('items must be an array with 1 to 50 entries'),
    body('items.*.product_id').isInt({ min: 1 }).withMessage('product_id must be a positive integer').toInt(),
    body('items.*.quantity').isInt({ min: 1, max: 100 }).withMessage('quantity must be between 1 and 100').toInt(),
    body('shipping_address').trim().notEmpty().withMessage('Shipping address is required')
        .isLength({ max: 500 }).withMessage('Shipping address must not exceed 500 characters'),
    body('contact_phone').trim().notEmpty().withMessage('Contact phone is required')
        .matches(/^[+\d][\d\s()-]{6,19}$/).withMessage('Contact phone is not a valid phone number')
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
    createOrderRules, orderStatusRules, orderListRules, ORDER_STATUSES
};
