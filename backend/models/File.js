const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    fileName: {
      type: String,
      required: [true, 'File name is required'],
      trim: true,
      maxlength: 200,
    },
    originalName: { type: String, required: true },
    description: { type: String, trim: true, default: '' },
    category: { type: String, trim: true, default: 'General', index: true },
    tags: { type: [String], default: [] },
    uploadDate: { type: Date, default: Date.now, index: true },
    fileType: { type: String, required: true, uppercase: true },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true },
    storagePath: { type: String, default: '' },
    blobId: { type: mongoose.Schema.Types.ObjectId, ref: 'FileBlob', default: null },
  },
  { timestamps: true }
);

fileSchema.index({ user: 1, category: 1, uploadDate: -1 });
fileSchema.index({ fileName: 'text', description: 'text', tags: 'text' });

module.exports = mongoose.model('File', fileSchema);
