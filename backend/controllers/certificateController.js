const Certificate = require('../models/Certificate');
const { sendSuccess, sendError, asyncHandler } = require('../utils/response');
const { isValidObjectId, sanitizeUrl } = require('../utils/validators');
const { saveUploadedBlob, deleteStoredFile, sendStoredFile } = require('../config/upload');

exports.getCertificates = asyncHandler(async (req, res) => {
  const { category, search, sort } = req.query;
  const query = { user: req.user._id };

  if (category && category !== 'All') query.category = category;
  if (search) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ name: regex }, { issuingOrganization: regex }, { description: regex }];
  }

  let sortObj = { issueDate: -1 };
  if (sort === 'oldest') sortObj = { issueDate: 1 };
  else if (sort === 'name') sortObj = { name: 1 };

  const certificates = await Certificate.find(query).sort(sortObj);
  return sendSuccess(res, 200, 'Certificates retrieved.', { certificates });
});

exports.createCertificate = asyncHandler(async (req, res) => {
  const { name, issuingOrganization, issueDate } = req.body;
  if (!name || !issuingOrganization || !issueDate) {
    return sendError(res, 400, 'Certificate name, issuing organization, and issue date are required.');
  }

  let fileMeta = { originalName: '', mimeType: '', fileSize: 0, storagePath: '', blobId: null };
  if (req.file) {
    const blob = await saveUploadedBlob(req.user._id, req.file);
    fileMeta = {
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      storagePath: '',
      blobId: blob._id,
    };
  }

  const certificate = await Certificate.create({
    user: req.user._id,
    name: name.trim(),
    issuingOrganization: issuingOrganization.trim(),
    category: req.body.category || 'Course',
    issueDate: new Date(issueDate),
    expiryDate: req.body.expiryDate ? new Date(req.body.expiryDate) : null,
    certificateId: req.body.certificateId || '',
    credentialUrl: sanitizeUrl(req.body.credentialUrl),
    description: req.body.description || '',
    file: fileMeta,
  });

  return sendSuccess(res, 201, 'Certificate added successfully.', { certificate });
});

exports.updateCertificate = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return sendError(res, 400, 'Invalid certificate ID.');
  }

  const cert = await Certificate.findOne({ _id: req.params.id, user: req.user._id });
  if (!cert) {
    return sendError(res, 404, 'Certificate not found.');
  }

  for (const f of ['name', 'issuingOrganization', 'category', 'certificateId', 'description']) {
    if (req.body[f] !== undefined) cert[f] = req.body[f];
  }
  if (req.body.credentialUrl !== undefined) cert.credentialUrl = sanitizeUrl(req.body.credentialUrl);
  if (req.body.issueDate !== undefined) cert.issueDate = new Date(req.body.issueDate);
  if (req.body.expiryDate !== undefined) {
    cert.expiryDate = req.body.expiryDate ? new Date(req.body.expiryDate) : null;
  }

  if (req.file) {
    if (cert.file) await deleteStoredFile(cert.file);
    const blob = await saveUploadedBlob(req.user._id, req.file);
    cert.file = {
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      storagePath: '',
      blobId: blob._id,
    };
  }

  await cert.save();
  return sendSuccess(res, 200, 'Certificate updated successfully.', { certificate: cert });
});

exports.downloadCertificate = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid certificate ID.');
  const cert = await Certificate.findOne({ _id: req.params.id, user: req.user._id });
  if (!cert || !cert.file) return sendError(res, 404, 'Certificate file not found.');

  const sent = await sendStoredFile(res, cert.file, false);
  if (!sent) return sendError(res, 404, 'Certificate file not found. Please re-upload it.');
});

exports.previewCertificate = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid certificate ID.');
  const cert = await Certificate.findOne({ _id: req.params.id, user: req.user._id });
  if (!cert || !cert.file) return sendError(res, 404, 'Certificate file not found.');

  const sent = await sendStoredFile(res, cert.file, true);
  if (!sent) return sendError(res, 404, 'Certificate file not found. Please re-upload it.');
});

exports.deleteCertificate = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid certificate ID.');
  const cert = await Certificate.findOne({ _id: req.params.id, user: req.user._id });
  if (!cert) return sendError(res, 404, 'Certificate not found.');

  if (cert.file) await deleteStoredFile(cert.file);
  await Certificate.deleteOne({ _id: cert._id });
  return sendSuccess(res, 200, 'Certificate deleted successfully.');
});
