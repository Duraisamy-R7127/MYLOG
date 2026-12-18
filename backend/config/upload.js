const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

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
      'application/octet-stream', // some browsers send this for zip/pptx/docx; extension check still enforces safety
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

const ensureDir = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

const createUploader = (group = 'files') => {
  const rules = ALLOWED_GROUPS[group] || ALLOWED_GROUPS.files;

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      const userDir = path.join(UPLOAD_ROOT, req.user ? String(req.user._id) : 'anonymous');
      ensureDir(userDir);
      cb(null, userDir);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${uuidv4()}${ext}`);
    },
  });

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

const safeUnlink = (filePath) => {
  if (!filePath) return;
  try {
    const resolved = path.resolve(filePath);
    if (resolved.startsWith(UPLOAD_ROOT) && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
  } catch (err) {
    console.error('Failed to remove file:', err.message);
  }
};

module.exports = {
  UPLOAD_ROOT,
  MAX_FILE_SIZE,
  createUploader,
  safeUnlink,
};
