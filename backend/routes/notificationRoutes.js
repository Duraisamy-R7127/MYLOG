const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', notificationController.getNotifications);
router.patch('/read-all', notificationController.markAllRead);
router.patch('/:id/read', notificationController.markAsRead);
router.delete('/:id', notificationController.deleteNotification);
router.put('/preferences', notificationController.updatePreferences);
router.get('/vapid-public-key', notificationController.getVapidKey);
router.post('/push-subscribe', notificationController.subscribePush);
router.post('/push-unsubscribe', notificationController.unsubscribePush);

module.exports = router;
