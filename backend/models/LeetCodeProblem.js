const mongoose = require('mongoose');

const TOPICS = [
  'Array',
  'String',
  'Linked List',
  'Tree',
  'Graph',
  'Dynamic Programming',
  'Sorting',
  'Searching',
  'Stack',
  'Queue',
  'Hash Table',
  'Recursion',
  'Other',
];

const LANGUAGES = ['Python', 'Java', 'C', 'C++', 'JavaScript', 'Other'];

const leetCodeProblemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    problemNumber: {
      type: Number,
      required: [true, 'LeetCode problem number is required'],
      min: [1, 'Problem number must be at least 1'],
    },
    problemName: {
      type: String,
      required: [true, 'Problem name is required'],
      trim: true,
      maxlength: [200, 'Problem name cannot exceed 200 characters'],
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      required: [true, 'Difficulty is required'],
      default: 'Easy',
      index: true,
    },
    topic: {
      type: String,
      enum: TOPICS,
      default: 'Array',
      index: true,
    },
    language: {
      type: String,
      enum: LANGUAGES,
      default: 'Python',
      index: true,
    },
    solvedDate: {
      type: Date,
      required: [true, 'Solved date is required'],
      default: Date.now,
      index: true,
    },
    problemUrl: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '' },
    timeComplexity: { type: String, trim: true, default: '' },
    spaceComplexity: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

leetCodeProblemSchema.index({ userId: 1, problemNumber: 1 }, { unique: true });
leetCodeProblemSchema.index({ userId: 1, solvedDate: -1 });
leetCodeProblemSchema.index(
  { problemName: 'text', notes: 'text' },
  { language_override: 'textSearchLanguage' }
);

module.exports = mongoose.model('LeetCodeProblem', leetCodeProblemSchema);
