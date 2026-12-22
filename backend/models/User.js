const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const pushSubscriptionSchema = new mongoose.Schema(
  {
    endpoint: { type: String, required: true },
    expirationTime: { type: Number, default: null },
    keys: {
      p256dh: { type: String, required: true },
      auth: { type: String, required: true },
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [100, 'Full name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    pinEnabled: { type: Boolean, default: false },
    pinHash: { type: String, select: false, default: null },
    pinLength: { type: Number, enum: [4, 6], default: 4 },
    autoLockMinutes: { type: Number, min: 1, max: 120, default: 15 },
    profilePicture: {
      originalName: { type: String, default: '' },
      mimeType: { type: String, default: '' },
      storagePath: { type: String, default: '' },
      blobId: { type: mongoose.Schema.Types.ObjectId, ref: 'FileBlob', default: null },
    },
    phoneNumber: { type: String, trim: true, default: '' },
    collegeName: { type: String, trim: true, default: '' },
    department: { type: String, trim: true, default: '' },
    yearOfStudy: { type: String, trim: true, default: '' },
    bio: { type: String, trim: true, maxlength: 500, default: '' },
    linkedinUrl: { type: String, trim: true, default: '' },
    linkedinUrl2: { type: String, trim: true, default: '' },
    githubUrl: { type: String, trim: true, default: '' },
    githubUrl2: { type: String, trim: true, default: '' },
    portfolioUrl: { type: String, trim: true, default: '' },
    portfolioUrl2: { type: String, trim: true, default: '' },
    theme: { type: String, enum: ['dark', 'light'], default: 'dark' },
    timezone: { type: String, default: 'Asia/Kolkata' },
    notificationPreferences: {
      taskReminders: { type: Boolean, default: true },
      taskDeadlines: { type: Boolean, default: true },
      overdueAlerts: { type: Boolean, default: true },
      hackathonReminders: { type: Boolean, default: true },
      projectDeadlines: { type: Boolean, default: true },
      browserPush: { type: Boolean, default: true },
    },
    pushSubscriptions: { type: [pushSubscriptionSchema], default: [] },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (this.isModified('password') && this.password) {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
  }
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.comparePin = async function (candidatePin) {
  if (!this.pinHash) return false;
  return bcrypt.compare(String(candidatePin), this.pinHash);
};

userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.pinHash;
  delete obj.pushSubscriptions;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
