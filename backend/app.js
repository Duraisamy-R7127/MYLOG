
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const pinRoutes = require('./routes/pinRoutes');
const taskRoutes = require('./routes/taskRoutes');
const hackathonRoutes = require('./routes/hackathonRoutes');
const projectRoutes = require('./routes/projectRoutes');
const ideaRoutes = require('./routes/ideaRoutes');
const fileRoutes = require('./routes/fileRoutes');
const certificateRoutes = require('./routes/certificateRoutes');
const resumeRoutes = require('./routes/resumeRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const leetcodeRoutes = require('./routes/leetcodeRoutes');
const dsRoutes = require('./routes/dsRoutes');

const app = express();

// Security middleware
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
    xFrameOptions: false,
  })
);

// CORS configuration
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

// Body parser
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Root route
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to MyLog Backend API',
    status: 'Running',
  });
});

// Health check route
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'MyLog API is running',
    timestamp: new Date().toISOString(),
  });
});

// Authentication routes
app.use('/api/auth', authRoutes);

// PIN routes
app.use('/api/pin', pinRoutes);

// Task routes
app.use('/api/tasks', taskRoutes);

// Hackathon routes
app.use('/api/hackathons', hackathonRoutes);

// Project routes
app.use('/api/projects', projectRoutes);

// Ideas routes
app.use('/api/ideas', ideaRoutes);

// File routes
app.use('/api/files', fileRoutes);

// Certificate routes
app.use('/api/certificates', certificateRoutes);

// Resume routes
app.use('/api/resumes', resumeRoutes);

// Notification routes
app.use('/api/notifications', notificationRoutes);

// Dashboard routes
app.use('/api/dashboard', dashboardRoutes);

// LeetCode routes
app.use('/api/leetcode', leetcodeRoutes);

// Data Structures routes
app.use('/api/data-structures', dsRoutes);

// 404 handler
app.use(notFound);

// Global error handler
app.use(errorHandler);

module.exports = app;
