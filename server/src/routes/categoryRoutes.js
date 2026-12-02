const express = require('express');
const router = express.Router();

const controller = require('../controllers/categoryController');
const { authenticate, requireRole } = require('../middleware/auth');
const { checkValidation } = require('../middleware/validate');
const { idParam, categoryRules } = require('../middleware/validators');

const adminOnly = [authenticate, requireRole('admin')];

router.get('/', controller.list);
router.get('/:id', idParam, checkValidation, controller.getOne);
router.post('/', adminOnly, categoryRules, checkValidation, controller.create);
router.put('/:id', adminOnly, idParam, categoryRules, checkValidation, controller.update);
router.delete('/:id', adminOnly, idParam, checkValidation, controller.remove);

module.exports = router;
