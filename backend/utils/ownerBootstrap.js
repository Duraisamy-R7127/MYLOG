const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const User = require('../models/User');

/**
 * Ensures a single personal owner User document exists in MongoDB.
 * Preserves any existing user data and initializes pinHash from INITIAL_PIN if not set.
 */
const ensureOwnerUser = async () => {
  let user = await User.findOne().sort({ createdAt: 1 }).select('+pinHash +password');

  const rawInitialPin = String(process.env.INITIAL_PIN || '1234').trim();
  const validInitialPin = /^(\d{4}|\d{6})$/.test(rawInitialPin) ? rawInitialPin : '1234';

  if (!user) {
    const salt = await bcrypt.genSalt(12);
    const pinHash = await bcrypt.hash(validInitialPin, salt);
    user = await User.create({
      fullName: process.env.OWNER_NAME || 'MyLog User',
      email: process.env.OWNER_EMAIL || 'owner@mylog.local',
      password: crypto.randomBytes(24).toString('hex'),
      pinEnabled: true,
      pinHash,
      pinLength: validInitialPin.length,
      autoLockMinutes: 15,
    });
    return user;
  }

  if (!user.pinHash) {
    const salt = await bcrypt.genSalt(12);
    user.pinHash = await bcrypt.hash(validInitialPin, salt);
    user.pinEnabled = true;
    user.pinLength = validInitialPin.length;
    await user.save();
  }

  return user;
};

module.exports = { ensureOwnerUser };
