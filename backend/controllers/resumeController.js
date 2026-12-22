const Resume = require('../models/Resume');
const { sendSuccess, sendError, asyncHandler } = require('../utils/response');
const { isValidObjectId } = require('../utils/validators');
const { saveUploadedBlob, deleteStoredFile, sendStoredFile } = require('../config/upload');

exports.getResumes = asyncHandler(async (req, res) => {
  const resumes = await Resume.find({ user: req.user._id }).sort({
    isPrimary: -1,
    lastUpdatedDate: -1,
  });
  return sendSuccess(res, 200, 'Resumes retrieved.', { resumes });
});

exports.uploadResume = asyncHandler(async (req, res) => {
  if (!req.file) {
    return sendError(res, 400, 'Please upload a resume file (PDF, DOC, or DOCX).');
  }
  const { title, version, description, isPrimary } = req.body;
  if (!title || !title.trim()) {
    return sendError(res, 400, 'Resume title is required.');
  }

  const blob = await saveUploadedBlob(req.user._id, req.file);
  const count = await Resume.countDocuments({ user: req.user._id });
  const makePrimary = isPrimary === 'true' || isPrimary === true || count === 0;

  if (makePrimary) {
    await Resume.updateMany({ user: req.user._id }, { isPrimary: false });
  }

  const resume = await Resume.create({
    user: req.user._id,
    title: title.trim(),
    version: (version || 'v1.0').trim(),
    description: description || '',
    uploadDate: new Date(),
    lastUpdatedDate: new Date(),
    isPrimary: makePrimary,
    file: {
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      storagePath: '',
      blobId: blob._id,
    },
  });

  return sendSuccess(res, 201, 'Resume uploaded successfully.', { resume });
});

exports.updateResume = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return sendError(res, 400, 'Invalid resume ID.');
  }

  const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
  if (!resume) {
    return sendError(res, 404, 'Resume not found.');
  }

  if (req.body.title !== undefined && req.body.title.trim()) resume.title = req.body.title.trim();
  if (req.body.version !== undefined && req.body.version.trim()) resume.version = req.body.version.trim();
  if (req.body.description !== undefined) resume.description = req.body.description;

  if (req.file) {
    if (resume.file) await deleteStoredFile(resume.file);
    const blob = await saveUploadedBlob(req.user._id, req.file);
    resume.file = {
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      storagePath: '',
      blobId: blob._id,
    };
  }

  resume.lastUpdatedDate = new Date();
  await resume.save();
  return sendSuccess(res, 200, 'Resume updated successfully.', { resume });
});

exports.setPrimaryResume = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid resume ID.');
  const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
  if (!resume) return sendError(res, 404, 'Resume not found.');

  await Resume.updateMany({ user: req.user._id }, { isPrimary: false });
  resume.isPrimary = true;
  await resume.save();

  return sendSuccess(res, 200, 'Primary resume updated.', { resume });
});

exports.downloadResume = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid resume ID.');
  const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
  if (!resume || !resume.file) return sendError(res, 404, 'Resume file not found.');

  const sent = await sendStoredFile(res, resume.file, false);
  if (!sent) return sendError(res, 404, 'Resume file not found. Please re-upload this resume.');
});

exports.previewResume = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid resume ID.');
  const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
  if (!resume || !resume.file) return sendError(res, 404, 'Resume file not found.');

  const sent = await sendStoredFile(res, resume.file, true);
  if (!sent) return sendError(res, 404, 'Resume file not found. Please re-upload this resume.');
});

exports.deleteResume = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid resume ID.');
  const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
  if (!resume) return sendError(res, 404, 'Resume not found.');

  if (resume.file) await deleteStoredFile(resume.file);
  const wasPrimary = resume.isPrimary;
  await Resume.deleteOne({ _id: resume._id });

  if (wasPrimary) {
    const latest = await Resume.findOne({ user: req.user._id }).sort({ lastUpdatedDate: -1 });
    if (latest) {
      latest.isPrimary = true;
      await latest.save();
    }
  }

  return sendSuccess(res, 200, 'Resume deleted successfully.');
});
