const { body, validationResult } = require('express-validator');

const validateRegister = [
    body('full_name')
        .trim()
        .notEmpty().withMessage('Full name is required')
        .isLength({ max: 100 }).withMessage('Full name must not exceed 100 characters'),

    body('email')
        .trim()
        .isEmail().withMessage('A valid email is required')
        .normalizeEmail()
        .isLength({ max: 255 }).withMessage('Email must not exceed 255 characters'),

    body('password')
        .isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),

    body('phone')
        .optional({ values: 'falsy' })
        .isLength({ max: 20 }).withMessage('Phone must not exceed 20 characters')
];

const validateLogin = [
    body('email')
        .trim()
        .isEmail().withMessage('A valid email is required')
        .normalizeEmail(),

    body('password')
        .notEmpty().withMessage('Password is required')
];

const checkValidation = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            status: 'error',
            errors: errors.array().map(error => ({
                field: error.path,
                message: error.msg
            }))
        });
    }

    next();
};

module.exports = {
    validateRegister,
    validateLogin,
    checkValidation
};
