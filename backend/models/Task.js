const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      maxlength: [160, 'Task title cannot exceed 160 characters'],
    },
    description: { type: String, trim: true, default: '' },
    category: { type: String, trim: true, default: 'General' },
    taskDate: { type: Date, required: [true, 'Task date is required'], index: true },
    startTime: { type: String, trim: true, default: '' }, // HH:mm
    endTime: { type: String, trim: true, default: '' },   // HH:mm
    priority: {
      type: String,
      enum: ['High', 'Medium', 'Low'],
      default: 'Medium',
      index: true,
    },
    reminderAt: { type: Date, default: null },
    reminderSent: { type: Boolean, default: false },
    overdueAlertSent: { type: Boolean, default: false },
    deadlineAlertSent: { type: Boolean, default: false },
    notes: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Completed', 'Overdue'],
      default: 'Pending',
      index: true,
    },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

taskSchema.index({ user: 1, taskDate: 1, status: 1 });
taskSchema.index({ title: 'text', description: 'text', category: 'text' });

/**
 * Compute the effective deadline Date for a task.
 * Uses taskDate + endTime if provided; otherwise end of taskDate (23:59:59.999).
 * Never treats startTime alone as the deadline.
 */
taskSchema.methods.getDeadline = function () {
  const d = new Date(this.taskDate);
  if (this.endTime && /^\d{1,2}:\d{2}$/.test(this.endTime)) {
    const [hours, mins] = this.endTime.split(':').map(Number);
    d.setHours(hours, mins, 59, 999);
  } else {
    d.setHours(23, 59, 59, 999);
  }
  return d;
};

module.exports = mongoose.model('Task', taskSchema);
