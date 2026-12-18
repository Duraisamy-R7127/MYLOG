require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const { ensureOwnerUser } = require('../utils/ownerBootstrap');

const run = async () => {
  const rawPin = String(process.env.INITIAL_PIN || '1234').trim();
  if (!/^(\d{4}|\d{6})$/.test(rawPin)) {
    console.error('INITIAL_PIN in .env must be 4 or 6 digits.');
    process.exit(1);
  }

  await connectDB();
  const user = await ensureOwnerUser();
  const salt = await bcrypt.genSalt(12);
  user.pinHash = await bcrypt.hash(rawPin, salt);
  user.pinEnabled = true;
  user.pinLength = rawPin.length;
  await user.save();

  console.log(`PIN has been reset to INITIAL_PIN (${rawPin.length} digits) for ${user.fullName}.`);
  process.exit(0);
};

run().catch((err) => {
  console.error('Failed to reset PIN:', err.message);
  process.exit(1);
});
