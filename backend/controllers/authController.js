const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');
const User = require('../models/User');
const Task = require('../models/Task');
const Hackathon = require('../models/Hackathon');
const Project = require('../models/Project');
const Idea = require('../models/Idea');
const FileModel = require('../models/File');
const Certificate = require('../models/Certificate');
const Resume = require('../models/Resume');
const Notification = require('../models/Notification');
const { sendSuccess, sendError, asyncHandler } = require('../utils/response');
const { isValidEmail, sanitizeUrl } = require('../utils/validators');
const { saveUploadedBlob, deleteStoredFile, sendStoredFile, safeUnlink } = require('../config/upload');

const generateToken = (userId, rememberMe = false) => {
  const expiresIn = rememberMe ? '30d' : process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn });
};

exports.register = asyncHandler(async (req, res) => {
  const { fullName, email, password, confirmPassword, timezone } = req.body;

  if (!fullName || !email || !password) {
    return sendError(res, 400, 'Full name, email, and password are required.');
  }
  if (!isValidEmail(email)) {
    return sendError(res, 400, 'Please enter a valid email address.');
  }
  if (String(password).length < 6) {
    return sendError(res, 400, 'Password must be at least 6 characters long.');
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    return sendError(res, 400, 'Passwords do not match.');
  }

  const existing = await User.findOne({ email: String(email).toLowerCase().trim() });
  if (existing) {
    return sendError(res, 409, 'An account with this email already exists.');
  }

  const user = await User.create({
    fullName: fullName.trim(),
    email: String(email).toLowerCase().trim(),
    password,
    timezone: timezone || 'Asia/Kolkata',
  });

  const token = generateToken(user._id, false);
  return sendSuccess(res, 201, 'Registration successful.', {
    token,
    user: user.toSafeObject(),
  });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password, rememberMe } = req.body;

  if (!email || !password) {
    return sendError(res, 400, 'Email and password are required.');
  }

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
  if (!user) {
    return sendError(res, 401, 'Invalid email or password.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return sendError(res, 401, 'Invalid email or password.');
  }

  const token = generateToken(user._id, Boolean(rememberMe));
  return sendSuccess(res, 200, 'Login successful.', {
    token,
    user: user.toSafeObject(),
  });
});

exports.getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'User profile retrieved.', {
    user: req.user.toSafeObject(),
  });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = [
    'fullName',
    'phoneNumber',
    'collegeName',
    'department',
    'yearOfStudy',
    'bio',
    'linkedinUrl',
    'linkedinUrl2',
    'githubUrl',
    'githubUrl2',
    'portfolioUrl',
    'portfolioUrl2',
    'theme',
    'timezone',
  ];

  const user = await User.findById(req.user._id);
  if (!user) return sendError(res, 404, 'User not found.');

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      if (
        ['linkedinUrl', 'linkedinUrl2', 'githubUrl', 'githubUrl2', 'portfolioUrl', 'portfolioUrl2'].includes(
          field
        )
      ) {
        user[field] = sanitizeUrl(req.body[field]);
      } else {
        user[field] = req.body[field];
      }
    }
  }

  await user.save();
  return sendSuccess(res, 200, 'Profile updated successfully.', {
    user: user.toSafeObject(),
  });
});

exports.uploadProfilePicture = asyncHandler(async (req, res) => {
  if (!req.file) {
    return sendError(res, 400, 'Please upload an image file.');
  }

  const user = await User.findById(req.user._id);
  if (!user) {
    return sendError(res, 404, 'User not found.');
  }

  if (user.profilePicture) {
    await deleteStoredFile(user.profilePicture);
  }

  const blob = await saveUploadedBlob(req.user._id, req.file);
  user.profilePicture = {
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    storagePath: '',
    blobId: blob._id,
  };
  await user.save();

  return sendSuccess(res, 200, 'Profile picture updated.', {
    user: user.toSafeObject(),
  });
});

exports.getProfilePicture = asyncHandler(async (req, res) => {
  const pic = req.user.profilePicture;
  if (!pic || (!pic.blobId && !pic.storagePath)) {
    return sendError(res, 404, 'No profile picture found.');
  }
  const sent = await sendStoredFile(res, pic, true);
  if (!sent) return sendError(res, 404, 'No profile picture found.');
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword, confirmNewPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return sendError(res, 400, 'Current password and new password are required.');
  }
  if (String(newPassword).length < 6) {
    return sendError(res, 400, 'New password must be at least 6 characters.');
  }
  if (confirmNewPassword !== undefined && newPassword !== confirmNewPassword) {
    return sendError(res, 400, 'New passwords do not match.');
  }

  const user = await User.findById(req.user._id).select('+password');
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    return sendError(res, 401, 'Current password is incorrect.');
  }

  user.password = newPassword;
  await user.save();
  return sendSuccess(res, 200, 'Password changed successfully.');
});

exports.exportPersonalData = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const [tasks, hackathons, projects, ideas, files, certificates, resumes, notifications] =
    await Promise.all([
      Task.find({ user: userId }).lean(),
      Hackathon.find({ user: userId }).lean(),
      Project.find({ user: userId }).lean(),
      Idea.find({ user: userId }).lean(),
      FileModel.find({ user: userId }).lean(),
      Certificate.find({ user: userId }).lean(),
      Resume.find({ user: userId }).lean(),
      Notification.find({ user: userId }).lean(),
    ]);

  return sendSuccess(res, 200, 'Personal data exported.', {
    exportedAt: new Date().toISOString(),
    user: req.user.toSafeObject(),
    tasks,
    hackathons,
    projects,
    ideas,
    files,
    certificates,
    resumes,
    notifications,
  });
});

exports.deleteAccount = asyncHandler(async (req, res) => {
  const { password } = req.body;
  if (!password) {
    return sendError(res, 400, 'Password confirmation is required to delete your account.');
  }

  const user = await User.findById(req.user._id).select('+password');
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return sendError(res, 401, 'Incorrect password.');
  }

  const userId = user._id;

  // Clean up stored files
  const [files, certs, resumes, hacks, projs, ideas] = await Promise.all([
    FileModel.find({ user: userId }),
    Certificate.find({ user: userId }),
    Resume.find({ user: userId }),
    Hackathon.find({ user: userId }),
    Project.find({ user: userId }),
    Idea.find({ user: userId }),
  ]);

  if (user.profilePicture?.storagePath) safeUnlink(user.profilePicture.storagePath);
  files.forEach((f) => safeUnlink(f.storagePath));
  certs.forEach((c) => safeUnlink(c.file?.storagePath));
  resumes.forEach((r) => safeUnlink(r.file?.storagePath));
  hacks.forEach((h) => h.documents?.forEach((d) => safeUnlink(d.storagePath)));
  projs.forEach((p) => {
    if (p.thumbnail?.storagePath) safeUnlink(p.thumbnail.storagePath);
    p.levels?.forEach((l) => l.attachments?.forEach((a) => safeUnlink(a.storagePath)));
  });
  ideas.forEach((i) => i.attachments?.forEach((a) => safeUnlink(a.storagePath)));

  await Promise.all([
    Task.deleteMany({ user: userId }),
    Hackathon.deleteMany({ user: userId }),
    Project.deleteMany({ user: userId }),
    Idea.deleteMany({ user: userId }),
    FileModel.deleteMany({ user: userId }),
    Certificate.deleteMany({ user: userId }),
    Resume.deleteMany({ user: userId }),
    Notification.deleteMany({ user: userId }),
    User.deleteOne({ _id: userId }),
  ]);

  return sendSuccess(res, 200, 'Account and all associated data permanently deleted.');
});
