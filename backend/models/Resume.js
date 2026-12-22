const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Resume title is required'],
      trim: true,
      maxlength: 160,
    },
    version: {
      type: String,
      required: [true, 'Resume version is required'],
      trim: true,
      default: 'v1.0',
    },
    description: { type: String, trim: true, default: '' },
    uploadDate: { type: Date, default: Date.now },
    lastUpdatedDate: { type: Date, default: Date.now },
    isPrimary: { type: Boolean, default: false, index: true },
    file: {
      originalName: { type: String, required: true },
      mimeType: { type: String, required: true },
      fileSize: { type: Number, required: true },
      storagePath: { type: String, default: '' },
      blobId: { type: mongoose.Schema.Types.ObjectId, ref: 'FileBlob', default: null },
    },
  },
  { timestamps: true }
);

resumeSchema.index({ user: 1, isPrimary: 1, lastUpdatedDate: -1 });

module.exports = mongoose.model('Resume', resumeSchema);
