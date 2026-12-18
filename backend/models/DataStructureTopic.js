const mongoose = require('mongoose');

const dataStructureTopicSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DataStructureCategory',
      required: true,
      index: true,
    },
    categoryName: { type: String, required: true, trim: true },
    topicName: {
      type: String,
      required: [true, 'Topic name is required'],
      trim: true,
      maxlength: 180,
    },
    definition: { type: String, trim: true, default: '' },
    detailedExplanation: { type: String, trim: true, default: '' },
    personalNotes: { type: String, trim: true, default: '' },
    importantPoints: { type: String, trim: true, default: '' },
    realWorldExamples: { type: String, trim: true, default: '' },
    algorithms: { type: String, trim: true, default: '' },
    advantages: { type: String, trim: true, default: '' },
    disadvantages: { type: String, trim: true, default: '' },
    applications: { type: String, trim: true, default: '' },
    dateStudied: { type: Date, default: Date.now },
    lastStudiedDate: { type: Date, default: Date.now },
    nextRevisionDate: { type: Date, default: null, index: true },
    learningStatus: {
      type: String,
      enum: ['Not Started', 'Currently Learning', 'Completed', 'Need Revision'],
      default: 'Currently Learning',
      index: true,
    },
    completionPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 25,
    },
  },
  { timestamps: true }
);

dataStructureTopicSchema.index({ userId: 1, categoryId: 1, learningStatus: 1 });
dataStructureTopicSchema.index({
  topicName: 'text',
  categoryName: 'text',
  definition: 'text',
  detailedExplanation: 'text',
  personalNotes: 'text',
});

module.exports = mongoose.model('DataStructureTopic', dataStructureTopicSchema);
