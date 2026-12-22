const mongoose = require('mongoose');

const roundSchema = new mongoose.Schema(
  {
    roundNumber: { type: Number, required: true, min: 1 },
    roundName: { type: String, required: [true, 'Round name is required'], trim: true },
    description: { type: String, trim: true, default: '' },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    startTime: { type: String, trim: true, default: '' },
    endTime: { type: String, trim: true, default: '' },
    submissionDeadline: { type: Date, default: null },
    submissionLink: { type: String, trim: true, default: '' },
    instructions: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['Upcoming', 'In Progress', 'Submitted', 'Qualified', 'Not Selected', 'Completed'],
      default: 'Upcoming',
    },
    results: { type: String, trim: true, default: '' },
    reminderAt: { type: Date, default: null },
    reminderSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const documentSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true },
    storagePath: { type: String, default: '' },
    blobId: { type: mongoose.Schema.Types.ObjectId, ref: 'FileBlob', default: null },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const hackathonSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Hackathon name is required'],
      trim: true,
      maxlength: 160,
    },
    organizer: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    theme: { type: String, trim: true, default: '' },
    problemStatement: { type: String, trim: true, default: '' },
    track: { type: String, trim: true, default: '' },
    type: {
      type: String,
      enum: ['Online', 'Offline', 'Hybrid'],
      default: 'Online',
    },
    teamName: { type: String, trim: true, default: '' },
    teamSize: { type: Number, min: 1, max: 50, default: 1 },
    teamMembers: { type: [String], default: [] },
    officialUrl: { type: String, trim: true, default: '' },
    registrationUrl: { type: String, trim: true, default: '' },
    submissionUrl: { type: String, trim: true, default: '' },
    contactLink: { type: String, trim: true, default: '' },
    regOpenDate: { type: Date, default: null },
    regCloseDate: { type: Date, default: null },
    eventStartDate: { type: Date, default: null },
    eventEndDate: { type: Date, default: null },
    prizeDetails: { type: String, trim: true, default: '' },
    eligibility: { type: String, trim: true, default: '' },
    venue: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '' },
    documents: { type: [documentSchema], default: [] },
    status: {
      type: String,
      enum: ['Interested', 'Registered', 'In Progress', 'Completed', 'Not Selected', 'Won'],
      default: 'Interested',
      index: true,
    },
    rounds: { type: [roundSchema], default: [] },
    regReminderSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

hackathonSchema.index({ user: 1, status: 1 });
hackathonSchema.index({ name: 'text', organizer: 'text', theme: 'text', track: 'text' });

module.exports = mongoose.model('Hackathon', hackathonSchema);
