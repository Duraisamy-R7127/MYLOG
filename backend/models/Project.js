const mongoose = require('mongoose');

const levelTaskSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Task title is required'], trim: true },
    completed: { type: Boolean, default: false },
    dueDate: { type: Date, default: null },
  },
  { _id: true }
);

const attachmentSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true },
    storagePath: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const levelSchema = new mongoose.Schema(
  {
    order: { type: Number, required: true, min: 1 },
    name: { type: String, required: [true, 'Level name is required'], trim: true },
    description: { type: String, trim: true, default: '' },
    startDate: { type: Date, default: null },
    dueDate: { type: Date, default: null },
    assignedMembers: { type: [String], default: [] },
    tasks: { type: [levelTaskSchema], default: [] },
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Completed'],
      default: 'Pending',
    },
    progressPercentage: { type: Number, min: 0, max: 100, default: 0 },
    notes: { type: String, trim: true, default: '' },
    attachments: { type: [attachmentSchema], default: [] },
  },
  { timestamps: true }
);

const projectSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      maxlength: 160,
    },
    description: { type: String, trim: true, default: '' },
    category: { type: String, trim: true, default: 'Academic' },
    type: {
      type: String,
      enum: ['Individual', 'Team'],
      default: 'Individual',
    },
    teamName: { type: String, trim: true, default: '' },
    teamMembers: { type: [String], default: [] },
    technologies: { type: [String], default: [] },
    githubUrl: { type: String, trim: true, default: '' },
    liveDemoUrl: { type: String, trim: true, default: '' },
    docsUrl: { type: String, trim: true, default: '' },
    startDate: { type: Date, default: null },
    expectedCompletionDate: { type: Date, default: null },
    priority: {
      type: String,
      enum: ['High', 'Medium', 'Low'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: ['Planning', 'In Progress', 'On Hold', 'Completed', 'Archived'],
      default: 'Planning',
      index: true,
    },
    thumbnail: {
      originalName: { type: String, default: '' },
      mimeType: { type: String, default: '' },
      storagePath: { type: String, default: '' },
    },
    notes: { type: String, trim: true, default: '' },
    levels: { type: [levelSchema], default: [] },
    overallProgress: { type: Number, min: 0, max: 100, default: 0 },
    deadlineAlertSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

projectSchema.index({ user: 1, status: 1 });
projectSchema.index({ name: 'text', description: 'text', category: 'text' });

projectSchema.methods.recalculateProgress = function () {
  if (!this.levels || this.levels.length === 0) {
    this.overallProgress = this.status === 'Completed' ? 100 : 0;
    return this.overallProgress;
  }

  let totalPct = 0;
  for (const level of this.levels) {
    if (level.tasks && level.tasks.length > 0) {
      const done = level.tasks.filter((t) => t.completed).length;
      level.progressPercentage = Math.round((done / level.tasks.length) * 100);
      if (done === level.tasks.length) {
        level.status = 'Completed';
      } else if (done > 0) {
        level.status = 'In Progress';
      } else if (level.status === 'Completed') {
        level.status = 'Pending';
      }
    } else {
      if (level.status === 'Completed') level.progressPercentage = 100;
      else if (level.status === 'Pending') level.progressPercentage = 0;
    }
    totalPct += level.progressPercentage;
  }

  this.overallProgress = Math.round(totalPct / this.levels.length);
  return this.overallProgress;
};

projectSchema.pre('save', function (next) {
  this.recalculateProgress();
  next();
});

module.exports = mongoose.model('Project', projectSchema);
