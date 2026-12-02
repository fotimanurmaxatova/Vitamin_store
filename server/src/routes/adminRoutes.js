const express = require('express');
const router = express.Router();

const { authenticate, requireRole } = require('../middleware/auth');

router.get('/ping', authenticate, requireRole('admin'), (req, res) => {
    res.json({
        status: 'success',
        message: 'Admin access granted',
        user: req.user
    });
});

module.exports = router;
