const mongoose = require('mongoose');

const dataStructureNoteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    topicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DataStructureTopic',
      required: true,
      index: true,
    },
    title: { type: String, trim: true, default: 'Study Notes' },
    content: { type: String, default: '' },
    highlights: { type: [String], default: [] },
    referenceUrls: { type: [String], default: [] },
  },
  { timestamps: true }
);

dataStructureNoteSchema.index({ userId: 1, topicId: 1 }, { unique: true });

module.exports = mongoose.model('DataStructureNote', dataStructureNoteSchema);
