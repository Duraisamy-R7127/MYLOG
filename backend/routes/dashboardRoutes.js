const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/stats', dashboardController.getStats);
router.get('/recent-activities', dashboardController.getRecentActivities);
router.get('/upcoming-deadlines', dashboardController.getUpcomingDeadlines);
router.get('/calendar-events', dashboardController.getCalendarEvents);

module.exports = router;
