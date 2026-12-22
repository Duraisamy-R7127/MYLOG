const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Certificate name is required'],
      trim: true,
      maxlength: 180,
    },
    issuingOrganization: {
      type: String,
      required: [true, 'Issuing organization is required'],
      trim: true,
      maxlength: 160,
    },
    category: { type: String, trim: true, default: 'Course', index: true },
    issueDate: { type: Date, required: [true, 'Issue date is required'], index: true },
    expiryDate: { type: Date, default: null },
    certificateId: { type: String, trim: true, default: '' },
    credentialUrl: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    file: {
      originalName: { type: String, default: '' },
      mimeType: { type: String, default: '' },
      fileSize: { type: Number, default: 0 },
      storagePath: { type: String, default: '' },
      blobId: { type: mongoose.Schema.Types.ObjectId, ref: 'FileBlob', default: null },
    },
  },
  { timestamps: true }
);

certificateSchema.index({ user: 1, category: 1, issueDate: -1 });
certificateSchema.index({ name: 'text', issuingOrganization: 'text', description: 'text' });

module.exports = mongoose.model('Certificate', certificateSchema);
