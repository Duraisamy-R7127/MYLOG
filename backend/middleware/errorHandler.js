const multer = require('multer');
const { sendError } = require('../utils/response');

const notFound = (req, res) => {
  return sendError(res, 404, `Route not found: ${req.method} ${req.originalUrl}`);
};

const errorHandler = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendError(res, 400, 'File size exceeds the maximum allowed limit.');
    }
    return sendError(res, 400, err.message);
  }

  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return sendError(res, 400, errors[0] || 'Validation error', errors);
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return sendError(res, 409, `Duplicate value for ${field}.`);
  }

  if (err.name === 'CastError') {
    return sendError(res, 400, `Invalid ${err.path}: ${err.value}`);
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error';
  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error(err);
  }
  return sendError(res, statusCode, message);
};

module.exports = { notFound, errorHandler };
