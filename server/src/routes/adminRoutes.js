const express = require('express');
const router = express.Router();

const { authenticate, requireRole } = require('../middleware/auth');
const { checkValidation } = require('../middleware/validate');
const { productListRules, orderListRules, settingsRules, idParam } = require('../middleware/validators');
const contactController = require('../controllers/contactController');
const adminController = require('../controllers/adminController');
const productController = require('../controllers/productController');
const orderController = require('../controllers/orderController');
const settingsController = require('../controllers/settingsController');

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
router.get('/products/:id', idParam, checkValidation, productController.getOneAdmin);
router.get('/orders', orderListRules, checkValidation, orderController.listAll);
router.put('/settings', settingsRules, checkValidation, settingsController.update);
router.get('/messages', contactController.list);
router.patch('/messages/:id/read', idParam, checkValidation, contactController.markRead);
router.delete('/messages/:id', idParam, checkValidation, contactController.remove);

module.exports = router;
