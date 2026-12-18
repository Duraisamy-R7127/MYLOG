const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendSuccess, sendError, asyncHandler } = require('../utils/response');
const { isValidObjectId } = require('../utils/validators');
const { isPushConfigured, getVapidPublicKey } = require('../services/pushService');

exports.getNotifications = asyncHandler(async (req, res) => {
  const { unreadOnly, type } = req.query;
  const query = { user: req.user._id };

  if (unreadOnly === 'true') query.isRead = false;
  if (type && type !== 'All') query.type = type;

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(query).sort({ createdAt: -1 }).limit(100),
    Notification.countDocuments({ user: req.user._id, isRead: false }),
  ]);

  return sendSuccess(res, 200, 'Notifications retrieved.', { notifications, unreadCount });
});

exports.markAsRead = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid notification ID.');
  const notif = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { isRead: true },
    { new: true }
  );
  if (!notif) return sendError(res, 404, 'Notification not found.');
  return sendSuccess(res, 200, 'Notification marked as read.', { notification: notif });
});

exports.markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  return sendSuccess(res, 200, 'All notifications marked as read.');
});

exports.deleteNotification = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid notification ID.');
  const notif = await Notification.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!notif) return sendError(res, 404, 'Notification not found.');
  return sendSuccess(res, 200, 'Notification deleted.');
});

exports.updatePreferences = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const keys = [
    'taskReminders',
    'taskDeadlines',
    'overdueAlerts',
    'hackathonReminders',
    'projectDeadlines',
    'browserPush',
  ];

  for (const k of keys) {
    if (req.body[k] !== undefined) {
      user.notificationPreferences[k] = Boolean(req.body[k]);
    }
  }
  await user.save();

  return sendSuccess(res, 200, 'Notification preferences updated.', {
    notificationPreferences: user.notificationPreferences,
    user: user.toSafeObject(),
  });
});

exports.getVapidKey = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'VAPID configuration status.', {
    configured: isPushConfigured(),
    publicKey: getVapidPublicKey(),
  });
});

exports.subscribePush = asyncHandler(async (req, res) => {
  const subscription = req.body;
  if (!subscription || !subscription.endpoint || !subscription.keys?.p256dh || !subscription.keys?.auth) {
    return sendError(res, 400, 'Invalid push subscription payload.');
  }

  const user = await User.findById(req.user._id);
  const exists = user.pushSubscriptions.some((s) => s.endpoint === subscription.endpoint);
  if (!exists) {
    user.pushSubscriptions.push(subscription);
    await user.save();
  }

  return sendSuccess(res, 200, 'Push subscription saved.');
});

exports.unsubscribePush = asyncHandler(async (req, res) => {
  const { endpoint } = req.body;
  const user = await User.findById(req.user._id);
  user.pushSubscriptions = user.pushSubscriptions.filter((s) => s.endpoint !== endpoint);
  await user.save();
  return sendSuccess(res, 200, 'Push subscription removed.');
});
