const express = require('express');
const { query } = require('express-validator');
const router = express.Router();

const controller = require('../controllers/productController');
const { authenticate, requireRole } = require('../middleware/auth');
const { checkValidation } = require('../middleware/validate');
const { idParam, productRules, productListRules } = require('../middleware/validators');

const adminOnly = [authenticate, requireRole('admin')];

router.get('/', productListRules, checkValidation, controller.listPublic);
router.get('/brands', query('category').optional().matches(/^[a-z0-9-]{2,60}(,[a-z0-9-]{2,60}){0,19}$/), checkValidation, controller.brands);
router.get('/:id', idParam, checkValidation, controller.getOne);
router.post('/', adminOnly, productRules(false), checkValidation, controller.create);
router.put('/:id', adminOnly, idParam, productRules(true), checkValidation, controller.update);
router.delete('/:id', adminOnly, idParam, checkValidation, controller.remove);

module.exports = router;
