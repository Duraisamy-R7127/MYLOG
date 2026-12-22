const multer = require('multer');
const path = require('path');
const fs = require('fs');
const FileBlob = require('../models/FileBlob');

const UPLOAD_ROOT = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');
const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE || '10485760', 10);

const ALLOWED_GROUPS = {
  files: {
    extensions: ['.pdf', '.ppt', '.pptx', '.doc', '.docx', '.xls', '.xlsx', '.jpg', '.jpeg', '.png', '.zip'],
    mimes: [
      'application/pdf',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'image/jpeg',
      'image/png',
      'application/zip',
      'application/x-zip-compressed',
      'application/octet-stream',
    ],
  },
  certificates: {
    extensions: ['.pdf', '.png', '.jpg', '.jpeg'],
    mimes: ['application/pdf', 'image/png', 'image/jpeg'],
  },
  resumes: {
    extensions: ['.pdf', '.doc', '.docx'],
    mimes: [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
  },
  images: {
    extensions: ['.png', '.jpg', '.jpeg', '.webp'],
    mimes: ['image/png', 'image/jpeg', 'image/webp'],
  },
};

const createUploader = (group = 'files') => {
  const rules = ALLOWED_GROUPS[group] || ALLOWED_GROUPS.files;

  const storage = multer.memoryStorage();

  const fileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mimeOk = rules.mimes.includes(file.mimetype);
    const extOk = rules.extensions.includes(ext);

    if (!extOk || !mimeOk) {
      const err = new Error(`Invalid file type. Allowed extensions: ${rules.extensions.join(', ')}`);
      err.statusCode = 400;
      return cb(err);
    }
    cb(null, true);
  };

  return multer({
    storage,
    fileFilter,
    limits: { fileSize: MAX_FILE_SIZE },
  });
};

const saveUploadedBlob = async (userId, file) => {
  const blob = await FileBlob.create({
    user: userId,
    originalName: file.originalname,
    mimeType: file.mimetype,
    fileSize: file.size,
    data: file.buffer,
  });
  return blob;
};

const deleteStoredFile = async ({ blobId, storagePath }) => {
  if (blobId) {
    await FileBlob.deleteOne({ _id: blobId }).catch(() => {});
  }
  if (storagePath) {
    try {
      const resolved = path.resolve(storagePath);
      if (resolved.startsWith(UPLOAD_ROOT) && fs.existsSync(resolved)) {
        fs.unlinkSync(resolved);
      }
    } catch {
      // ignore
    }
  }
};

const sendStoredFile = async (res, { blobId, storagePath, originalName, mimeType }, inline = false) => {
  if (blobId) {
    const blob = await FileBlob.findById(blobId);
    if (blob && blob.data) {
      res.setHeader('Content-Type', blob.mimeType || mimeType || 'application/octet-stream');
      res.setHeader(
        'Content-Disposition',
        `${inline ? 'inline' : 'attachment'}; filename="${encodeURIComponent(blob.originalName || originalName || 'file')}"`
      );
      return res.send(blob.data);
    }
  }

  if (storagePath && fs.existsSync(storagePath)) {
    if (inline) {
      res.setHeader('Content-Type', mimeType || 'application/octet-stream');
      res.setHeader(
        'Content-Disposition',
        `inline; filename="${encodeURIComponent(originalName || 'file')}"`
      );
      return res.sendFile(path.resolve(storagePath));
    }
    return res.download(path.resolve(storagePath), originalName || 'file');
  }

  return null;
};

const safeUnlink = (filePath) => {
  if (!filePath) return;
  try {
    const resolved = path.resolve(filePath);
    if (resolved.startsWith(UPLOAD_ROOT) && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
  } catch {
    // ignore
  }
};

module.exports = {
  UPLOAD_ROOT,
  MAX_FILE_SIZE,
  createUploader,
  saveUploadedBlob,
  deleteStoredFile,
  sendStoredFile,
  safeUnlink,
};
