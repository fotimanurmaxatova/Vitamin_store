const { body, validationResult } = require('express-validator');

const USERNAME_RE = /^[a-z0-9_.]{3,30}$/;
const UZ_PHONE_RE = /^\+998\d{9}$/;

const validateRegister = [
    body('full_name')
        .trim()
        .notEmpty().withMessage('Full name is required')
        .isLength({ max: 100 }).withMessage('Full name must not exceed 100 characters'),

    body('username')
        .trim()
        .toLowerCase()
        .matches(USERNAME_RE).withMessage('Username must be 3-30 characters: letters, numbers, "_" or "."'),

    body('email')
        .trim()
        .isEmail().withMessage('A valid email is required')
        .normalizeEmail({ gmail_remove_dots: false, gmail_remove_subaddress: false })
        .isLength({ max: 255 }).withMessage('Email must not exceed 255 characters'),

    body('password')
        .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
        // bcrypt only uses the first 72 bytes, so longer passwords are rejected.
        .isLength({ max: 72 }).withMessage('Password must not exceed 72 characters')
        .matches(/[A-Za-z]/).withMessage('Password must contain at least one letter')
        .matches(/\d/).withMessage('Password must contain at least one number'),

    // Uzbekistan mobile number: +998 and 9 digits (spaces/dashes are removed first)
    body('phone')
        .customSanitizer((v) => (typeof v === 'string' ? v.replace(/[\s()-]/g, '') : v))
        .matches(UZ_PHONE_RE).withMessage('Phone must be in the format +998XXXXXXXXX')
];

const validateLogin = [
    body('username')
        .trim()
        .toLowerCase()
        .notEmpty().withMessage('Username is required')
        .isLength({ max: 30 }).withMessage('Username must not exceed 30 characters'),

    body('password')
        .notEmpty().withMessage('Password is required')
];

const checkValidation = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            status: 'error',
            message: 'Validation failed',
            errors: errors.array().map(error => ({
                field: error.path,
                message: error.msg
            }))
        });
    }

    next();
};

module.exports = {
    USERNAME_RE,
    UZ_PHONE_RE,
    validateRegister,
    validateLogin,
    checkValidation
};
