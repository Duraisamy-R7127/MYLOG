const fs = require('fs');
const path = require('path');
const Project = require('../models/Project');
const { sendSuccess, sendError, asyncHandler } = require('../utils/response');
const { isValidObjectId, sanitizeUrl, parseStringArray } = require('../utils/validators');
const { safeUnlink } = require('../config/upload');

const DEFAULT_LEVELS = [
  'Level 1 – Idea and Planning',
  'Level 2 – Research and Analysis',
  'Level 3 – UI/UX Design',
  'Level 4 – Development',
  'Level 5 – Testing',
  'Level 6 – Deployment',
  'Level 7 – Documentation',
];

exports.getProjects = asyncHandler(async (req, res) => {
  const { status, priority, category, search } = req.query;
  const query = { user: req.user._id };

  if (status && status !== 'All') query.status = status;
  if (priority && priority !== 'All') query.priority = priority;
  if (category && category !== 'All') query.category = category;
  if (search) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ name: regex }, { description: regex }, { category: regex }];
  }

  const projects = await Project.find(query).sort({ updatedAt: -1 });
  return sendSuccess(res, 200, 'Projects retrieved.', { projects });
});

exports.getProjectById = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid project ID.');
  const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
  if (!project) return sendError(res, 404, 'Project not found.');
  return sendSuccess(res, 200, 'Project retrieved.', { project });
});

exports.createProject = asyncHandler(async (req, res) => {
  const { name, useDefaultLevels } = req.body;
  if (!name || !name.trim()) {
    return sendError(res, 400, 'Project name is required.');
  }

  let levels = [];
  if (Array.isArray(req.body.levels) && req.body.levels.length > 0) {
    levels = req.body.levels.map((lvl, idx) => ({ ...lvl, order: lvl.order || idx + 1 }));
  } else if (useDefaultLevels !== false) {
    levels = DEFAULT_LEVELS.map((lvlName, idx) => ({
      order: idx + 1,
      name: lvlName,
      status: 'Pending',
      progressPercentage: 0,
    }));
  }

  const project = await Project.create({
    user: req.user._id,
    name: name.trim(),
    description: req.body.description || '',
    category: req.body.category || 'Academic',
    type: req.body.type || 'Individual',
    teamName: req.body.teamName || '',
    teamMembers: parseStringArray(req.body.teamMembers),
    technologies: parseStringArray(req.body.technologies),
    githubUrl: sanitizeUrl(req.body.githubUrl),
    liveDemoUrl: sanitizeUrl(req.body.liveDemoUrl),
    docsUrl: sanitizeUrl(req.body.docsUrl),
    startDate: req.body.startDate || null,
    expectedCompletionDate: req.body.expectedCompletionDate || null,
    priority: req.body.priority || 'Medium',
    status: req.body.status || 'Planning',
    notes: req.body.notes || '',
    levels,
  });

  return sendSuccess(res, 201, 'Project created successfully.', { project });
});

exports.updateProject = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid project ID.');
  const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
  if (!project) return sendError(res, 404, 'Project not found.');

  const fields = ['name', 'description', 'category', 'type', 'teamName', 'priority', 'status', 'notes'];
  for (const f of fields) {
    if (req.body[f] !== undefined) project[f] = req.body[f];
  }
  for (const uf of ['githubUrl', 'liveDemoUrl', 'docsUrl']) {
    if (req.body[uf] !== undefined) project[uf] = sanitizeUrl(req.body[uf]);
  }
  for (const df of ['startDate', 'expectedCompletionDate']) {
    if (req.body[df] !== undefined) {
      project[df] = req.body[df] ? new Date(req.body[df]) : null;
      if (df === 'expectedCompletionDate') project.deadlineAlertSent = false;
    }
  }
  if (req.body.teamMembers !== undefined) project.teamMembers = parseStringArray(req.body.teamMembers);
  if (req.body.technologies !== undefined) project.technologies = parseStringArray(req.body.technologies);

  await project.save();
  return sendSuccess(res, 200, 'Project updated successfully.', { project });
});

exports.deleteProject = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid project ID.');
  const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
  if (!project) return sendError(res, 404, 'Project not found.');

  if (project.thumbnail?.storagePath) safeUnlink(project.thumbnail.storagePath);
  project.levels?.forEach((l) => l.attachments?.forEach((a) => safeUnlink(a.storagePath)));
  await Project.deleteOne({ _id: project._id });

  return sendSuccess(res, 200, 'Project deleted successfully.');
});

exports.uploadThumbnail = asyncHandler(async (req, res) => {
  if (!req.file) return sendError(res, 400, 'Please upload a thumbnail image.');
  const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
  if (!project) {
    safeUnlink(req.file.path);
    return sendError(res, 404, 'Project not found.');
  }

  if (project.thumbnail?.storagePath) safeUnlink(project.thumbnail.storagePath);
  project.thumbnail = {
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    storagePath: req.file.path,
  };
  await project.save();
  return sendSuccess(res, 200, 'Thumbnail uploaded.', { project });
});

exports.getThumbnail = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
  if (!project || !project.thumbnail?.storagePath || !fs.existsSync(project.thumbnail.storagePath)) {
    return sendError(res, 404, 'Thumbnail not found.');
  }
  res.setHeader('Content-Type', project.thumbnail.mimeType || 'image/jpeg');
  return res.sendFile(path.resolve(project.thumbnail.storagePath));
});

// Level Management
exports.addLevel = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
  if (!project) return sendError(res, 404, 'Project not found.');
  if (!req.body.name) return sendError(res, 400, 'Level name is required.');

  const nextOrder = project.levels.length > 0
    ? Math.max(...project.levels.map((l) => l.order || 0)) + 1
    : 1;

  project.levels.push({
    order: req.body.order || nextOrder,
    name: req.body.name.trim(),
    description: req.body.description || '',
    startDate: req.body.startDate || null,
    dueDate: req.body.dueDate || null,
    assignedMembers: parseStringArray(req.body.assignedMembers),
    status: req.body.status || 'Pending',
    progressPercentage: Number(req.body.progressPercentage) || 0,
    notes: req.body.notes || '',
  });

  await project.save();
  return sendSuccess(res, 201, 'Level added.', { project });
});

exports.updateLevel = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
  if (!project) return sendError(res, 404, 'Project not found.');

  const level = project.levels.id(req.params.levelId);
  if (!level) return sendError(res, 404, 'Level not found.');

  for (const f of ['name', 'description', 'status', 'notes', 'progressPercentage', 'order']) {
    if (req.body[f] !== undefined) level[f] = req.body[f];
  }
  for (const df of ['startDate', 'dueDate']) {
    if (req.body[df] !== undefined) level[df] = req.body[df] ? new Date(req.body[df]) : null;
  }
  if (req.body.assignedMembers !== undefined) {
    level.assignedMembers = parseStringArray(req.body.assignedMembers);
  }

  await project.save();
  return sendSuccess(res, 200, 'Level updated.', { project });
});

exports.deleteLevel = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
  if (!project) return sendError(res, 404, 'Project not found.');

  const level = project.levels.id(req.params.levelId);
  if (!level) return sendError(res, 404, 'Level not found.');

  level.attachments?.forEach((a) => safeUnlink(a.storagePath));
  level.deleteOne();
  project.levels.sort((a, b) => a.order - b.order).forEach((l, i) => {
    l.order = i + 1;
  });

  await project.save();
  return sendSuccess(res, 200, 'Level deleted.', { project });
});

exports.reorderLevels = asyncHandler(async (req, res) => {
  const { levelIds } = req.body;
  if (!Array.isArray(levelIds)) return sendError(res, 400, 'levelIds array is required.');

  const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
  if (!project) return sendError(res, 404, 'Project not found.');

  const map = new Map(project.levels.map((l) => [String(l._id), l]));
  const reordered = [];
  levelIds.forEach((id, idx) => {
    const lvl = map.get(String(id));
    if (lvl) {
      lvl.order = idx + 1;
      reordered.push(lvl);
      map.delete(String(id));
    }
  });
  for (const leftover of map.values()) {
    leftover.order = reordered.length + 1;
    reordered.push(leftover);
  }
  project.levels = reordered;

  await project.save();
  return sendSuccess(res, 200, 'Levels reordered.', { project });
});

// Level Tasks
exports.addLevelTask = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
  if (!project) return sendError(res, 404, 'Project not found.');

  const level = project.levels.id(req.params.levelId);
  if (!level) return sendError(res, 404, 'Level not found.');
  if (!req.body.title) return sendError(res, 400, 'Task title is required.');

  level.tasks.push({
    title: req.body.title.trim(),
    completed: Boolean(req.body.completed),
    dueDate: req.body.dueDate || null,
  });

  await project.save();
  return sendSuccess(res, 201, 'Level task added.', { project });
});

exports.updateLevelTask = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
  if (!project) return sendError(res, 404, 'Project not found.');

  const level = project.levels.id(req.params.levelId);
  if (!level) return sendError(res, 404, 'Level not found.');

  const task = level.tasks.id(req.params.taskId);
  if (!task) return sendError(res, 404, 'Level task not found.');

  if (req.body.title !== undefined) task.title = req.body.title.trim();
  if (req.body.completed !== undefined) task.completed = Boolean(req.body.completed);
  if (req.body.dueDate !== undefined) task.dueDate = req.body.dueDate || null;

  await project.save();
  return sendSuccess(res, 200, 'Level task updated.', { project });
});

exports.deleteLevelTask = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
  if (!project) return sendError(res, 404, 'Project not found.');

  const level = project.levels.id(req.params.levelId);
  if (!level) return sendError(res, 404, 'Level not found.');

  const task = level.tasks.id(req.params.taskId);
  if (!task) return sendError(res, 404, 'Level task not found.');

  task.deleteOne();
  await project.save();
  return sendSuccess(res, 200, 'Level task deleted.', { project });
});
