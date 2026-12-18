const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendError } = require('../utils/response');

const protect = async (req, res, next) => {
  try {
    let token = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.method === 'GET' && req.query && req.query.token) {
      token = String(req.query.token);
    }

    if (!token) {
      return sendError(res, 401, 'Not authorized. Authentication token missing.');
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return sendError(res, 500, 'Server JWT configuration missing.');
    }

    const decoded = jwt.verify(token, secret);
    const user = await User.findById(decoded.id);

    if (!user) {
      return sendError(res, 401, 'Not authorized. User account no longer exists.');
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return sendError(res, 401, 'Session expired. Please log in again.');
    }
    return sendError(res, 401, 'Not authorized. Invalid token.');
  }
};

module.exports = { protect };
