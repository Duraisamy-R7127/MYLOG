const webpush = require('web-push');
const User = require('../models/User');

let pushConfigured = false;

const initWebPush = () => {
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || 'mailto:admin@mylog.local';

  if (pub && priv) {
    try {
      webpush.setVapidDetails(subject, pub, priv);
      pushConfigured = true;
      console.log('Web Push (VAPID) configured.');
    } catch (err) {
      console.warn('Web Push configuration invalid, continuing with in-app notifications only:', err.message);
      pushConfigured = false;
    }
  } else {
    pushConfigured = false;
  }
};

const isPushConfigured = () => pushConfigured;
const getVapidPublicKey = () => process.env.VAPID_PUBLIC_KEY || '';

const sendPushToUser = async (userId, payload) => {
  if (!pushConfigured) return;

  const user = await User.findById(userId).select('pushSubscriptions notificationPreferences');
  if (!user || !user.notificationPreferences?.browserPush || !user.pushSubscriptions?.length) {
    return;
  }

  const validSubs = [];
  let changed = false;

  for (const sub of user.pushSubscriptions) {
    try {
      await webpush.sendNotification(sub, JSON.stringify(payload));
      validSubs.push(sub);
    } catch (err) {
      if (err.statusCode === 404 || err.statusCode === 410) {
        changed = true;
      } else {
        validSubs.push(sub);
      }
    }
  }

  if (changed) {
    user.pushSubscriptions = validSubs;
    await user.save();
  }
};

module.exports = {
  initWebPush,
  isPushConfigured,
  getVapidPublicKey,
  sendPushToUser,
};
