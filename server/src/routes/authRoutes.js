const express = require('express');
const router = express.Router();

const { register, login, getMe } = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const {
    validateRegister,
    validateLogin,
    checkValidation
} = require('../middleware/validate');

router.post('/register', validateRegister, checkValidation, register);
router.post('/login', validateLogin, checkValidation, login);
router.get('/me', authenticate, getMe);
module.exports = router;
