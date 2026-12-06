const express = require('express');
const router = express.Router();

const controller = require('../controllers/wishlistController');
const { authenticate } = require('../middleware/auth');
const { checkValidation } = require('../middleware/validate');
const { idParam } = require('../middleware/validators');

router.use(authenticate);

router.get('/', controller.list);
router.put('/:id', idParam, checkValidation, controller.add);
router.delete('/:id', idParam, checkValidation, controller.remove);

module.exports = router;
