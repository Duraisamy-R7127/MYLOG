const mongoose = require('mongoose');

const dataStructureRevisionSchema = new mongoose.Schema(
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
    revisedAt: { type: Date, default: Date.now },
    revisionNotes: { type: String, trim: true, default: '' },
    nextRevisionDate: { type: Date, default: null },
  },
  { timestamps: true }
);

dataStructureRevisionSchema.index({ userId: 1, topicId: 1, revisedAt: -1 });

module.exports = mongoose.model('DataStructureRevision', dataStructureRevisionSchema);
