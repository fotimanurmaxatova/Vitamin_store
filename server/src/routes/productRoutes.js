const express = require('express');
const router = express.Router();

const controller = require('../controllers/productController');
const { authenticate, requireRole } = require('../middleware/auth');
const { checkValidation } = require('../middleware/validate');
const { idParam, productRules, productListRules } = require('../middleware/validators');

const adminOnly = [authenticate, requireRole('admin')];

router.get('/', productListRules, checkValidation, controller.listPublic);
router.get('/:id', idParam, checkValidation, controller.getOne);
router.post('/', adminOnly, productRules(false), checkValidation, controller.create);
router.put('/:id', adminOnly, idParam, productRules(true), checkValidation, controller.update);
router.delete('/:id', adminOnly, idParam, checkValidation, controller.remove);

module.exports = router;
