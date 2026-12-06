const express = require('express');
const router = express.Router();

const { register, login, getMe, updateMe } = require('../controllers/authController');
const { profileRules } = require('../middleware/validators');
const { authenticate } = require('../middleware/auth');
const {
    validateRegister,
    validateLogin,
    checkValidation
} = require('../middleware/validate');

router.post('/register', validateRegister, checkValidation, register);
router.post('/login', validateLogin, checkValidation, login);
router.get('/me', authenticate, getMe);
router.patch('/me', authenticate, profileRules, checkValidation, updateMe);
module.exports = router;
