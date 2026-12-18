const Task = require('../models/Task');
const Hackathon = require('../models/Hackathon');
const Project = require('../models/Project');
const Idea = require('../models/Idea');
const FileModel = require('../models/File');
const Certificate = require('../models/Certificate');
const { sendSuccess, asyncHandler } = require('../utils/response');

exports.getStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const now = new Date();

  // Sync overdue tasks first
  const activeTasks = await Task.find({
    user: userId,
    status: { $in: ['Pending', 'In Progress'] },
  });
  for (const t of activeTasks) {
    if (t.getDeadline() < now) {
      t.status = 'Overdue';
      await t.save();
    }
  }

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  const [
    totalTasks,
    completedTasks,
    pendingTasks,
    overdueTasks,
    activeHackathons,
    ongoingProjects,
    totalCertificates,
    totalIdeas,
    todaysSchedule,
    allUserTasks,
  ] = await Promise.all([
    Task.countDocuments({ user: userId }),
    Task.countDocuments({ user: userId, status: 'Completed' }),
    Task.countDocuments({ user: userId, status: { $in: ['Pending', 'In Progress'] } }),
    Task.countDocuments({ user: userId, status: 'Overdue' }),
    Hackathon.countDocuments({ user: userId, status: { $in: ['Interested', 'Registered', 'In Progress'] } }),
    Project.countDocuments({ user: userId, status: { $in: ['Planning', 'In Progress'] } }),
    Certificate.countDocuments({ user: userId }),
    Idea.countDocuments({ user: userId }),
    Task.find({ user: userId, taskDate: { $gte: startOfToday, $lte: endOfToday } }).sort({ startTime: 1 }),
    Task.find({
      user: userId,
      taskDate: { $gte: new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000) },
    }).lean(),
  ]);

  // Weekly activity chart (last 7 days)
  const weeklyActivity = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
    const dayEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
    const dayTasks = allUserTasks.filter((t) => {
      const td = new Date(t.taskDate);
      return td >= dayStart && td <= dayEnd;
    });
    weeklyActivity.push({
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      date: dayStart.toISOString().slice(0, 10),
      total: dayTasks.length,
      completed: dayTasks.filter((t) => t.status === 'Completed').length,
    });
  }

  const productivityPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return sendSuccess(res, 200, 'Dashboard stats retrieved.', {
    stats: {
      totalTasks,
      completedTasks,
      pendingTasks,
      overdueTasks,
      activeHackathons,
      ongoingProjects,
      totalCertificates,
      totalIdeas,
      productivityPercentage,
    },
    todaysSchedule,
    weeklyActivity,
  });
});

exports.getRecentActivities = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const [tasks, projects, ideas, files] = await Promise.all([
    Task.find({ user: userId }).sort({ updatedAt: -1 }).limit(4).lean(),
    Project.find({ user: userId }).sort({ updatedAt: -1 }).limit(4).lean(),
    Idea.find({ user: userId }).sort({ updatedAt: -1 }).limit(4).lean(),
    FileModel.find({ user: userId }).sort({ updatedAt: -1 }).limit(4).lean(),
  ]);

  const activities = [
    ...tasks.map((t) => ({ id: t._id, type: 'Task', title: t.title, status: t.status, updatedAt: t.updatedAt })),
    ...projects.map((p) => ({ id: p._id, type: 'Project', title: p.name, status: p.status, updatedAt: p.updatedAt })),
    ...ideas.map((i) => ({ id: i._id, type: 'Idea', title: i.title, status: i.status, updatedAt: i.updatedAt })),
    ...files.map((f) => ({ id: f._id, type: 'File', title: f.fileName, status: f.fileType, updatedAt: f.updatedAt })),
  ]
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    .slice(0, 10);

  return sendSuccess(res, 200, 'Recent activities retrieved.', { activities });
});

exports.getUpcomingDeadlines = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

  const [tasks, hackathons, projects] = await Promise.all([
    Task.find({
      user: userId,
      status: { $in: ['Pending', 'In Progress'] },
      taskDate: { $gte: startOfToday },
    })
      .sort({ taskDate: 1 })
      .limit(10)
      .lean(),
    Hackathon.find({
      user: userId,
      status: { $in: ['Interested', 'Registered', 'In Progress'] },
    }).lean(),
    Project.find({
      user: userId,
      status: { $in: ['Planning', 'In Progress'] },
      expectedCompletionDate: { $gte: startOfToday },
    })
      .sort({ expectedCompletionDate: 1 })
      .limit(6)
      .lean(),
  ]);

  const deadlines = [];

  for (const t of tasks) {
    deadlines.push({
      id: t._id,
      type: 'Task',
      title: t.title,
      date: t.taskDate,
      meta: t.endTime ? `Due ${t.endTime}` : t.priority,
    });
  }

  for (const h of hackathons) {
    if (h.regCloseDate && new Date(h.regCloseDate) >= startOfToday) {
      deadlines.push({
        id: h._id,
        type: 'Hackathon Registration',
        title: `${h.name} (Reg Closes)`,
        date: h.regCloseDate,
        meta: h.organizer || h.type,
      });
    }
    for (const r of h.rounds || []) {
      const rDate = r.submissionDeadline || r.endDate || r.startDate;
      if (rDate && new Date(rDate) >= startOfToday && r.status !== 'Completed') {
        deadlines.push({
          id: `${h._id}-${r._id}`,
          type: 'Hackathon Round',
          title: `${h.name} – R${r.roundNumber}: ${r.roundName}`,
          date: rDate,
          meta: r.status,
        });
      }
    }
  }

  for (const p of projects) {
    deadlines.push({
      id: p._id,
      type: 'Project',
      title: p.name,
      date: p.expectedCompletionDate,
      meta: `${p.overallProgress}% complete`,
    });
  }

  deadlines.sort((a, b) => new Date(a.date) - new Date(b.date));
  return sendSuccess(res, 200, 'Upcoming deadlines retrieved.', { deadlines: deadlines.slice(0, 12) });
});

exports.getCalendarEvents = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const [tasks, hackathons, projects] = await Promise.all([
    Task.find({ user: userId }).lean(),
    Hackathon.find({ user: userId }).lean(),
    Project.find({ user: userId }).lean(),
  ]);

  const events = [];

  for (const t of tasks) {
    const dateStr = new Date(t.taskDate).toISOString().slice(0, 10);
    events.push({
      id: `task-${t._id}`,
      title: t.title,
      start: t.startTime ? `${dateStr}T${t.startTime}:00` : dateStr,
      end: t.endTime ? `${dateStr}T${t.endTime}:00` : undefined,
      allDay: !t.startTime,
      category: 'Task',
      color: t.status === 'Completed' ? '#10b981' : t.status === 'Overdue' ? '#ef4444' : '#3b82f6',
      extendedProps: { recordType: 'Task', record: t },
    });
    if (t.reminderAt) {
      events.push({
        id: `reminder-${t._id}`,
        title: `🔔 ${t.title}`,
        start: t.reminderAt,
        category: 'Reminder',
        color: '#f59e0b',
        extendedProps: { recordType: 'Reminder', record: t },
      });
    }
  }

  for (const h of hackathons) {
    if (h.regCloseDate) {
      events.push({
        id: `hack-reg-${h._id}`,
        title: `Reg Deadline: ${h.name}`,
        start: h.regCloseDate,
        allDay: true,
        category: 'Hackathon Deadline',
        color: '#a855f7',
        extendedProps: { recordType: 'Hackathon', record: h },
      });
    }
    if (h.eventStartDate) {
      events.push({
        id: `hack-event-${h._id}`,
        title: `🏆 ${h.name}`,
        start: h.eventStartDate,
        end: h.eventEndDate || undefined,
        allDay: true,
        category: 'Hackathon Event',
        color: '#ec4899',
        extendedProps: { recordType: 'Hackathon', record: h },
      });
    }
    for (const r of h.rounds || []) {
      const rDate = r.submissionDeadline || r.startDate;
      if (rDate) {
        events.push({
          id: `hack-round-${h._id}-${r._id}`,
          title: `${h.name} - R${r.roundNumber}: ${r.roundName}`,
          start: rDate,
          allDay: !r.submissionDeadline,
          category: 'Hackathon Round',
          color: '#8b5cf6',
          extendedProps: { recordType: 'HackathonRound', hackathon: h, round: r },
        });
      }
    }
  }

  for (const p of projects) {
    if (p.expectedCompletionDate) {
      events.push({
        id: `proj-${p._id}`,
        title: `📁 ${p.name} Due`,
        start: p.expectedCompletionDate,
        allDay: true,
        category: 'Project Deadline',
        color: '#14b8a6',
        extendedProps: { recordType: 'Project', record: p },
      });
    }
  }

  return sendSuccess(res, 200, 'Calendar events retrieved.', { events });
});
