const mongoose = require('mongoose');

const ideaAttachmentSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true },
    storagePath: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const ideaSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Idea title is required'],
      trim: true,
      maxlength: 160,
    },
    description: { type: String, trim: true, default: '' },
    category: { type: String, trim: true, default: 'General' },
    createdDate: { type: Date, default: Date.now },
    relatedProject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      default: null,
    },
    referenceLinks: { type: [String], default: [] },
    attachments: { type: [ideaAttachmentSchema], default: [] },
    priority: {
      type: String,
      enum: ['High', 'Medium', 'Low'],
      default: 'Medium',
    },
    tags: { type: [String], default: [] },
    status: {
      type: String,
      enum: ['New', 'Exploring', 'In Progress', 'Implemented', 'Archived'],
      default: 'New',
      index: true,
    },
    isFavorite: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

ideaSchema.index({ user: 1, status: 1, isFavorite: 1 });
ideaSchema.index({ title: 'text', description: 'text', category: 'text', tags: 'text' });

module.exports = mongoose.model('Idea', ideaSchema);
