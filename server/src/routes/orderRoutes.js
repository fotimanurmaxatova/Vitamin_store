const express = require('express');
const router = express.Router();

const controller = require('../controllers/orderController');
const { authenticate, requireRole } = require('../middleware/auth');
const { checkValidation } = require('../middleware/validate');
const { idParam, createOrderRules, orderStatusRules } = require('../middleware/validators');

// Every order route needs a valid token.
router.use(authenticate);

router.post('/', createOrderRules, checkValidation, controller.create);
router.get('/', controller.listMine);
router.get('/:id', idParam, checkValidation, controller.getOne);
router.patch('/:id/cancel', idParam, checkValidation, controller.cancelMine);
router.patch('/:id/status', requireRole('admin'), idParam, orderStatusRules, checkValidation, controller.updateStatus);

module.exports = router;
