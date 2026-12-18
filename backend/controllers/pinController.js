const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendSuccess, sendError, asyncHandler } = require('../utils/response');
const { isValidPin } = require('../utils/validators');
const { ensureOwnerUser } = require('../utils/ownerBootstrap');

const generateToken = (userId) => {
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn });
};

exports.getPinStatus = asyncHandler(async (req, res) => {
  const user = await ensureOwnerUser();
  return sendSuccess(res, 200, 'PIN status retrieved.', {
    pinEnabled: Boolean(user.pinEnabled),
    pinLength: user.pinLength || 4,
  });
});

exports.pinLogin = asyncHandler(async (req, res) => {
  const { pin } = req.body;
  const user = await ensureOwnerUser();

  if (user.pinEnabled) {
    if (!pin) {
      return sendError(res, 400, 'PIN is required.');
    }
    const isMatch = await user.comparePin(pin);
    if (!isMatch) {
      return sendError(res, 401, 'Incorrect PIN. Please try again.');
    }
  }

  const token = generateToken(user._id);
  return sendSuccess(res, 200, 'Application unlocked.', {
    token,
    user: user.toSafeObject(),
  });
});

exports.setupPin = asyncHandler(async (req, res) => {
  const { pin, confirmPin, autoLockMinutes } = req.body;

  if (!isValidPin(pin)) {
    return sendError(res, 400, 'PIN must be exactly 4 or 6 digits.');
  }
  if (pin !== confirmPin) {
    return sendError(res, 400, 'PIN and Confirm PIN do not match.');
  }

  const user = await User.findById(req.user._id).select('+pinHash');
  const salt = await bcrypt.genSalt(12);
  user.pinHash = await bcrypt.hash(String(pin), salt);
  user.pinEnabled = true;
  user.pinLength = String(pin).length;
  if (autoLockMinutes !== undefined) {
    user.autoLockMinutes = Math.min(120, Math.max(1, Number(autoLockMinutes) || 15));
  }
  await user.save();

  return sendSuccess(res, 200, 'PIN lock enabled successfully.', {
    user: user.toSafeObject(),
  });
});

exports.verifyPin = asyncHandler(async (req, res) => {
  const { pin } = req.body;
  if (!pin) {
    return sendError(res, 400, 'PIN is required.');
  }

  const user = await User.findById(req.user._id).select('+pinHash');
  if (!user || !user.pinEnabled || !user.pinHash) {
    return sendSuccess(res, 200, 'PIN lock is disabled.', { unlocked: true });
  }

  const isMatch = await user.comparePin(pin);
  if (!isMatch) {
    return sendError(res, 401, 'Incorrect PIN. Please try again.');
  }

  return sendSuccess(res, 200, 'PIN verified. Application unlocked.', {
    unlocked: true,
  });
});

exports.changePin = asyncHandler(async (req, res) => {
  const { currentPin, newPin, confirmNewPin } = req.body;
  if (!currentPin || !newPin) {
    return sendError(res, 400, 'Current PIN and new PIN are required.');
  }
  if (!isValidPin(newPin)) {
    return sendError(res, 400, 'New PIN must be exactly 4 or 6 digits.');
  }
  if (newPin !== confirmNewPin) {
    return sendError(res, 400, 'New PIN and confirmation do not match.');
  }

  const user = await User.findById(req.user._id).select('+pinHash');
  if (!user.pinEnabled || !user.pinHash) {
    return sendError(res, 400, 'PIN lock is not currently enabled.');
  }

  const isMatch = await user.comparePin(currentPin);
  if (!isMatch) {
    return sendError(res, 401, 'Incorrect PIN. Please try again.');
  }

  const salt = await bcrypt.genSalt(12);
  user.pinHash = await bcrypt.hash(String(newPin), salt);
  user.pinLength = String(newPin).length;
  await user.save();

  return sendSuccess(res, 200, 'PIN changed successfully.', {
    user: user.toSafeObject(),
  });
});

exports.updatePinSettings = asyncHandler(async (req, res) => {
  const { autoLockMinutes } = req.body;
  const user = await User.findById(req.user._id);

  if (autoLockMinutes !== undefined) {
    const mins = Number(autoLockMinutes);
    if (Number.isNaN(mins) || mins < 1 || mins > 120) {
      return sendError(res, 400, 'Auto lock duration must be between 1 and 120 minutes.');
    }
    user.autoLockMinutes = mins;
  }

  await user.save();
  return sendSuccess(res, 200, 'PIN settings updated.', {
    user: user.toSafeObject(),
  });
});

exports.disablePin = asyncHandler(async (req, res) => {
  const { pin } = req.body;
  if (!pin) {
    return sendError(res, 400, 'Current PIN is required to disable PIN lock.');
  }

  const user = await User.findById(req.user._id).select('+pinHash');
  if (!user.pinEnabled || !user.pinHash) {
    return sendError(res, 400, 'PIN lock is already disabled.');
  }

  const isMatch = await user.comparePin(pin);
  if (!isMatch) {
    return sendError(res, 401, 'Incorrect PIN. Please try again.');
  }

  user.pinEnabled = false;
  await user.save();

  return sendSuccess(res, 200, 'PIN lock disabled successfully.', {
    user: user.toSafeObject(),
  });
});

exports.lockNow = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'Application locked.', { locked: true });
});
