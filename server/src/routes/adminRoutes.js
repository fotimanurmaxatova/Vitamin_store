const express = require('express');
const router = express.Router();

const { authenticate, requireRole } = require('../middleware/auth');
const { checkValidation } = require('../middleware/validate');
const { productListRules, orderListRules } = require('../middleware/validators');
const adminController = require('../controllers/adminController');
const productController = require('../controllers/productController');
const orderController = require('../controllers/orderController');

// Everything under /api/admin requires an admin token.
router.use(authenticate, requireRole('admin'));

router.get('/ping', (req, res) => {
    res.json({
        status: 'success',
        message: 'Admin access granted',
        user: req.user
    });
});

router.get('/stats', adminController.stats);
router.get('/products', productListRules, checkValidation, productController.listAdmin);
router.get('/orders', orderListRules, checkValidation, orderController.listAll);

module.exports = router;
