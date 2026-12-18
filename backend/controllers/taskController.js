const Task = require('../models/Task');
const { sendSuccess, sendError, asyncHandler } = require('../utils/response');
const { isValidObjectId } = require('../utils/validators');

const syncOverdueTasksForUser = async (userId) => {
  const now = new Date();
  const active = await Task.find({
    user: userId,
    status: { $in: ['Pending', 'In Progress'] },
  });

  for (const task of active) {
    if (task.getDeadline() < now) {
      task.status = 'Overdue';
      await task.save();
    }
  }
};

exports.getTasks = asyncHandler(async (req, res) => {
  await syncOverdueTasksForUser(req.user._id);

  const { status, priority, category, search, date, view, sort } = req.query;
  const query = { user: req.user._id };

  if (status && status !== 'All') {
    query.status = status;
  }
  if (priority && priority !== 'All') {
    query.priority = priority;
  }
  if (category && category !== 'All') {
    query.category = category;
  }
  if (search) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ title: regex }, { description: regex }, { category: regex }, { notes: regex }];
  }

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  if (date) {
    const target = new Date(date);
    if (!Number.isNaN(target.getTime())) {
      const s = new Date(target.getFullYear(), target.getMonth(), target.getDate(), 0, 0, 0, 0);
      const e = new Date(target.getFullYear(), target.getMonth(), target.getDate(), 23, 59, 59, 999);
      query.taskDate = { $gte: s, $lte: e };
    }
  } else if (view === 'today') {
    query.taskDate = { $gte: startOfToday, $lte: endOfToday };
  } else if (view === 'upcoming') {
    query.taskDate = { $gt: endOfToday };
    query.status = { $in: ['Pending', 'In Progress'] };
  } else if (view === 'completed') {
    query.status = 'Completed';
  } else if (view === 'overdue') {
    query.status = 'Overdue';
  }

  let sortObj = { taskDate: 1, startTime: 1, createdAt: -1 };
  if (sort === 'deadline_desc') sortObj = { taskDate: -1, endTime: -1 };
  else if (sort === 'priority') sortObj = { priority: 1, taskDate: 1 };

  const tasks = await Task.find(query).sort(sortObj);
  return sendSuccess(res, 200, 'Tasks retrieved.', { tasks });
});

exports.getTaskById = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid task ID.');
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) return sendError(res, 404, 'Task not found.');
  return sendSuccess(res, 200, 'Task retrieved.', { task });
});

exports.createTask = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    category,
    taskDate,
    startTime,
    endTime,
    priority,
    reminderAt,
    notes,
    status,
  } = req.body;

  if (!title || !taskDate) {
    return sendError(res, 400, 'Task title and task date are required.');
  }

  const parsedDate = new Date(taskDate);
  if (Number.isNaN(parsedDate.getTime())) {
    return sendError(res, 400, 'Invalid task date.');
  }

  const task = new Task({
    user: req.user._id,
    title: title.trim(),
    description: description || '',
    category: category || 'General',
    taskDate: parsedDate,
    startTime: startTime || '',
    endTime: endTime || '',
    priority: priority || 'Medium',
    reminderAt: reminderAt ? new Date(reminderAt) : null,
    notes: notes || '',
    status: status || 'Pending',
    completedAt: status === 'Completed' ? new Date() : null,
  });

  if (task.status !== 'Completed' && task.getDeadline() < new Date()) {
    task.status = 'Overdue';
  }

  await task.save();
  return sendSuccess(res, 201, 'Task created successfully.', { task });
});

exports.updateTask = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid task ID.');

  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) return sendError(res, 404, 'Task not found.');

  const fields = ['title', 'description', 'category', 'startTime', 'endTime', 'priority', 'notes', 'status'];
  for (const f of fields) {
    if (req.body[f] !== undefined) task[f] = req.body[f];
  }

  if (req.body.taskDate !== undefined) {
    const parsed = new Date(req.body.taskDate);
    if (Number.isNaN(parsed.getTime())) return sendError(res, 400, 'Invalid task date.');
    task.taskDate = parsed;
  }

  if (req.body.reminderAt !== undefined) {
    task.reminderAt = req.body.reminderAt ? new Date(req.body.reminderAt) : null;
    task.reminderSent = false;
  }

  if (req.body.status === 'Completed') {
    task.completedAt = task.completedAt || new Date();
  } else if (req.body.status !== undefined) {
    task.completedAt = null;
    if (task.getDeadline() < new Date()) {
      task.status = 'Overdue';
    } else if (task.status === 'Overdue') {
      task.status = 'Pending';
    }
  }

  await task.save();
  return sendSuccess(res, 200, 'Task updated successfully.', { task });
});

exports.deleteTask = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid task ID.');
  const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!task) return sendError(res, 404, 'Task not found.');
  return sendSuccess(res, 200, 'Task deleted successfully.');
});
