const express = require('express');
const router = express.Router();
const pinController = require('../controllers/pinController');
const { protect } = require('../middleware/auth');
const { pinVerifyLimiter } = require('../middleware/rateLimiter');

// Public PIN-only access routes
router.get('/status', pinController.getPinStatus);
router.post('/login', pinVerifyLimiter, pinController.pinLogin);

// Protected PIN management routes
router.use(protect);
router.post('/setup', pinController.setupPin);
router.post('/verify', pinVerifyLimiter, pinController.verifyPin);
router.put('/change', pinController.changePin);
router.put('/settings', pinController.updatePinSettings);
router.post('/disable', pinController.disablePin);
router.post('/lock', pinController.lockNow);

module.exports = router;
