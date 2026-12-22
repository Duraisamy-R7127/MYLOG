const fs = require('fs');
const path = require('path');
const Hackathon = require('../models/Hackathon');
const { sendSuccess, sendError, asyncHandler } = require('../utils/response');
const { isValidObjectId, sanitizeUrl, parseStringArray } = require('../utils/validators');
const { saveUploadedBlob, deleteStoredFile, sendStoredFile, safeUnlink } = require('../config/upload');

exports.getHackathons = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const query = { user: req.user._id };

  if (status && status !== 'All') query.status = status;
  if (search) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ name: regex }, { organizer: regex }, { theme: regex }, { track: regex }];
  }

  const hackathons = await Hackathon.find(query).sort({ eventStartDate: 1, createdAt: -1 });
  return sendSuccess(res, 200, 'Hackathons retrieved.', { hackathons });
});

exports.getHackathonById = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid hackathon ID.');
  const hackathon = await Hackathon.findOne({ _id: req.params.id, user: req.user._id });
  if (!hackathon) return sendError(res, 404, 'Hackathon not found.');
  return sendSuccess(res, 200, 'Hackathon retrieved.', { hackathon });
});

exports.createHackathon = asyncHandler(async (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    return sendError(res, 400, 'Hackathon name is required.');
  }

  const data = {
    user: req.user._id,
    name: name.trim(),
    organizer: req.body.organizer || '',
    description: req.body.description || '',
    theme: req.body.theme || '',
    problemStatement: req.body.problemStatement || '',
    track: req.body.track || '',
    type: req.body.type || 'Online',
    teamName: req.body.teamName || '',
    teamSize: Number(req.body.teamSize) || 1,
    teamMembers: parseStringArray(req.body.teamMembers),
    officialUrl: sanitizeUrl(req.body.officialUrl),
    registrationUrl: sanitizeUrl(req.body.registrationUrl),
    submissionUrl: sanitizeUrl(req.body.submissionUrl),
    contactLink: sanitizeUrl(req.body.contactLink),
    regOpenDate: req.body.regOpenDate || null,
    regCloseDate: req.body.regCloseDate || null,
    eventStartDate: req.body.eventStartDate || null,
    eventEndDate: req.body.eventEndDate || null,
    prizeDetails: req.body.prizeDetails || '',
    eligibility: req.body.eligibility || '',
    venue: req.body.venue || '',
    notes: req.body.notes || '',
    status: req.body.status || 'Interested',
    rounds: Array.isArray(req.body.rounds) ? req.body.rounds : [],
  };

  const hackathon = await Hackathon.create(data);
  return sendSuccess(res, 201, 'Hackathon created successfully.', { hackathon });
});

exports.updateHackathon = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid hackathon ID.');
  const hackathon = await Hackathon.findOne({ _id: req.params.id, user: req.user._id });
  if (!hackathon) return sendError(res, 404, 'Hackathon not found.');

  const textFields = [
    'name', 'organizer', 'description', 'theme', 'problemStatement', 'track',
    'type', 'teamName', 'prizeDetails', 'eligibility', 'venue', 'notes', 'status',
  ];
  for (const f of textFields) {
    if (req.body[f] !== undefined) hackathon[f] = req.body[f];
  }

  const urlFields = ['officialUrl', 'registrationUrl', 'submissionUrl', 'contactLink'];
  for (const f of urlFields) {
    if (req.body[f] !== undefined) hackathon[f] = sanitizeUrl(req.body[f]);
  }

  const dateFields = ['regOpenDate', 'regCloseDate', 'eventStartDate', 'eventEndDate'];
  for (const f of dateFields) {
    if (req.body[f] !== undefined) {
      hackathon[f] = req.body[f] ? new Date(req.body[f]) : null;
      if (f === 'regCloseDate') hackathon.regReminderSent = false;
    }
  }

  if (req.body.teamSize !== undefined) hackathon.teamSize = Number(req.body.teamSize) || 1;
  if (req.body.teamMembers !== undefined) hackathon.teamMembers = parseStringArray(req.body.teamMembers);
  if (Array.isArray(req.body.rounds)) hackathon.rounds = req.body.rounds;

  await hackathon.save();
  return sendSuccess(res, 200, 'Hackathon updated successfully.', { hackathon });
});

exports.deleteHackathon = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid hackathon ID.');
  const hackathon = await Hackathon.findOne({ _id: req.params.id, user: req.user._id });
  if (!hackathon) return sendError(res, 404, 'Hackathon not found.');

  hackathon.documents?.forEach((doc) => safeUnlink(doc.storagePath));
  await Hackathon.deleteOne({ _id: hackathon._id });

  return sendSuccess(res, 200, 'Hackathon deleted successfully.');
});

exports.addRound = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid hackathon ID.');
  const hackathon = await Hackathon.findOne({ _id: req.params.id, user: req.user._id });
  if (!hackathon) return sendError(res, 404, 'Hackathon not found.');

  if (!req.body.roundName) return sendError(res, 400, 'Round name is required.');

  const nextNum = hackathon.rounds.length > 0
    ? Math.max(...hackathon.rounds.map((r) => r.roundNumber || 0)) + 1
    : 1;

  hackathon.rounds.push({
    roundNumber: Number(req.body.roundNumber) || nextNum,
    roundName: req.body.roundName.trim(),
    description: req.body.description || '',
    startDate: req.body.startDate || null,
    endDate: req.body.endDate || null,
    startTime: req.body.startTime || '',
    endTime: req.body.endTime || '',
    submissionDeadline: req.body.submissionDeadline || null,
    submissionLink: sanitizeUrl(req.body.submissionLink),
    instructions: req.body.instructions || '',
    status: req.body.status || 'Upcoming',
    results: req.body.results || '',
    reminderAt: req.body.reminderAt || null,
    reminderSent: false,
  });

  await hackathon.save();
  return sendSuccess(res, 201, 'Round added successfully.', { hackathon });
});

exports.updateRound = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid hackathon ID.');
  const hackathon = await Hackathon.findOne({ _id: req.params.id, user: req.user._id });
  if (!hackathon) return sendError(res, 404, 'Hackathon not found.');

  const round = hackathon.rounds.id(req.params.roundId);
  if (!round) return sendError(res, 404, 'Round not found.');

  const fields = [
    'roundNumber', 'roundName', 'description', 'startTime', 'endTime',
    'instructions', 'status', 'results',
  ];
  for (const f of fields) {
    if (req.body[f] !== undefined) round[f] = req.body[f];
  }
  if (req.body.submissionLink !== undefined) round.submissionLink = sanitizeUrl(req.body.submissionLink);
  for (const df of ['startDate', 'endDate', 'submissionDeadline', 'reminderAt']) {
    if (req.body[df] !== undefined) {
      round[df] = req.body[df] ? new Date(req.body[df]) : null;
      if (df === 'reminderAt') round.reminderSent = false;
    }
  }

  await hackathon.save();
  return sendSuccess(res, 200, 'Round updated successfully.', { hackathon });
});

exports.deleteRound = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid hackathon ID.');
  const hackathon = await Hackathon.findOne({ _id: req.params.id, user: req.user._id });
  if (!hackathon) return sendError(res, 404, 'Hackathon not found.');

  const round = hackathon.rounds.id(req.params.roundId);
  if (!round) return sendError(res, 404, 'Round not found.');

  round.deleteOne();
  await hackathon.save();
  return sendSuccess(res, 200, 'Round removed successfully.', { hackathon });
});

exports.uploadDocument = asyncHandler(async (req, res) => {
  if (!req.file) return sendError(res, 400, 'Please upload a document.');
  if (!isValidObjectId(req.params.id)) {
    return sendError(res, 400, 'Invalid hackathon ID.');
  }

  const hackathon = await Hackathon.findOne({ _id: req.params.id, user: req.user._id });
  if (!hackathon) {
    return sendError(res, 404, 'Hackathon not found.');
  }

  const blob = await saveUploadedBlob(req.user._id, req.file);
  hackathon.documents.push({
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    fileSize: req.file.size,
    storagePath: '',
    blobId: blob._id,
  });
  await hackathon.save();

  return sendSuccess(res, 201, 'Document uploaded.', { hackathon });
});

exports.downloadDocument = asyncHandler(async (req, res) => {
  const hackathon = await Hackathon.findOne({ _id: req.params.id, user: req.user._id });
  if (!hackathon) return sendError(res, 404, 'Hackathon not found.');

  const doc = hackathon.documents.id(req.params.docId);
  if (!doc) return sendError(res, 404, 'Document not found.');

  const sent = await sendStoredFile(res, doc, false);
  if (!sent) return sendError(res, 404, 'Document not found.');
});

exports.deleteDocument = asyncHandler(async (req, res) => {
  const hackathon = await Hackathon.findOne({ _id: req.params.id, user: req.user._id });
  if (!hackathon) return sendError(res, 404, 'Hackathon not found.');

  const doc = hackathon.documents.id(req.params.docId);
  if (!doc) return sendError(res, 404, 'Document not found.');

  await deleteStoredFile(doc);
  doc.deleteOne();
  await hackathon.save();
  return sendSuccess(res, 200, 'Document deleted.', { hackathon });
});
