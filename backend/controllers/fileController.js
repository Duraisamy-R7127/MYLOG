const path = require('path');
const FileModel = require('../models/File');
const { sendSuccess, sendError, asyncHandler } = require('../utils/response');
const { isValidObjectId, parseStringArray } = require('../utils/validators');
const { saveUploadedBlob, deleteStoredFile, sendStoredFile } = require('../config/upload');

exports.getFiles = asyncHandler(async (req, res) => {
  const { category, search, sort } = req.query;
  const query = { user: req.user._id };

  if (category && category !== 'All') query.category = category;
  if (search) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ fileName: regex }, { description: regex }, { tags: regex }];
  }

  let sortObj = { uploadDate: -1 };
  if (sort === 'oldest') sortObj = { uploadDate: 1 };
  else if (sort === 'size') sortObj = { fileSize: -1 };
  else if (sort === 'name') sortObj = { fileName: 1 };

  const files = await FileModel.find(query).sort(sortObj);
  return sendSuccess(res, 200, 'Files retrieved.', { files });
});

exports.uploadFile = asyncHandler(async (req, res) => {
  if (!req.file) {
    return sendError(res, 400, 'Please select a file to upload.');
  }

  const blob = await saveUploadedBlob(req.user._id, req.file);
  const ext = path.extname(req.file.originalname).replace('.', '').toUpperCase() || 'FILE';
  const fileDoc = await FileModel.create({
    user: req.user._id,
    fileName: (req.body.fileName || req.file.originalname).trim(),
    originalName: req.file.originalname,
    description: req.body.description || '',
    category: req.body.category || 'General',
    tags: parseStringArray(req.body.tags),
    uploadDate: new Date(),
    fileType: ext,
    mimeType: req.file.mimetype,
    fileSize: req.file.size,
    storagePath: '',
    blobId: blob._id,
  });

  return sendSuccess(res, 201, 'File uploaded successfully.', { file: fileDoc });
});

exports.updateFileMetadata = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid file ID.');
  const fileDoc = await FileModel.findOne({ _id: req.params.id, user: req.user._id });
  if (!fileDoc) return sendError(res, 404, 'File not found.');

  if (req.body.fileName !== undefined && req.body.fileName.trim()) {
    fileDoc.fileName = req.body.fileName.trim();
  }
  if (req.body.description !== undefined) fileDoc.description = req.body.description;
  if (req.body.category !== undefined) fileDoc.category = req.body.category;
  if (req.body.tags !== undefined) fileDoc.tags = parseStringArray(req.body.tags);

  await fileDoc.save();
  return sendSuccess(res, 200, 'File details updated.', { file: fileDoc });
});

exports.downloadFile = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid file ID.');
  const fileDoc = await FileModel.findOne({ _id: req.params.id, user: req.user._id });
  if (!fileDoc) return sendError(res, 404, 'File not found.');

  const sent = await sendStoredFile(res, fileDoc, false);
  if (!sent) return sendError(res, 404, 'File data not found. Please re-upload this file.');
});

exports.previewFile = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid file ID.');
  const fileDoc = await FileModel.findOne({ _id: req.params.id, user: req.user._id });
  if (!fileDoc) return sendError(res, 404, 'File not found.');

  const sent = await sendStoredFile(res, fileDoc, true);
  if (!sent) return sendError(res, 404, 'File data not found. Please re-upload this file.');
});

exports.deleteFile = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid file ID.');
  const fileDoc = await FileModel.findOne({ _id: req.params.id, user: req.user._id });
  if (!fileDoc) return sendError(res, 404, 'File not found.');

  await deleteStoredFile(fileDoc);
  await FileModel.deleteOne({ _id: fileDoc._id });
  return sendSuccess(res, 200, 'File deleted successfully.');
});
