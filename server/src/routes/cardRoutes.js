const express = require('express');
const router = express.Router();

const controller = require('../controllers/cardController');
const { authenticate } = require('../middleware/auth');
const { checkValidation } = require('../middleware/validate');
const { idParam, cardRules, topUpRules } = require('../middleware/validators');

router.use(authenticate);

router.get('/', controller.list);
router.post('/', cardRules, checkValidation, controller.create);
router.patch('/:id/top-up', idParam, topUpRules, checkValidation, controller.topUp);
router.delete('/:id', idParam, checkValidation, controller.remove);

module.exports = router;
