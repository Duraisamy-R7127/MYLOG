const mongoose = require('mongoose');

const dataStructureCodeSnippetSchema = new mongoose.Schema(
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
    codeTitle: {
      type: String,
      required: [true, 'Code title is required'],
      trim: true,
      maxlength: 160,
    },
    language: {
      type: String,
      enum: ['Python', 'Java', 'C', 'C++', 'JavaScript'],
      default: 'Python',
    },
    codeSnippet: {
      type: String,
      required: [true, 'Code snippet is required'],
    },
    codeExplanation: { type: String, trim: true, default: '' },
    sampleInput: { type: String, trim: true, default: '' },
    expectedOutput: { type: String, trim: true, default: '' },
    timeComplexity: { type: String, trim: true, default: '' },
    spaceComplexity: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

dataStructureCodeSnippetSchema.index({ userId: 1, topicId: 1, createdAt: -1 });

module.exports = mongoose.model('DataStructureCodeSnippet', dataStructureCodeSnippetSchema);
