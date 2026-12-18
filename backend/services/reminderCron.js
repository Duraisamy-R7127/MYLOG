const cron = require('node-cron');
const Task = require('../models/Task');
const Hackathon = require('../models/Hackathon');
const Project = require('../models/Project');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendPushToUser } = require('./pushService');

const createNotificationIfEnabled = async (user, prefKey, notifData) => {
  if (user.notificationPreferences && user.notificationPreferences[prefKey] === false) {
    return null;
  }

  const notification = await Notification.create({
    user: user._id,
    ...notifData,
  });

  await sendPushToUser(user._id, {
    title: notifData.title,
    body: notifData.message,
    tag: `${notifData.type}-${notifData.relatedId || Date.now()}`,
  });

  return notification;
};

const processScheduledReminders = async () => {
  const now = new Date();
  const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  // 1. Task custom reminders
  const reminderTasks = await Task.find({
    status: { $ne: 'Completed' },
    reminderAt: { $ne: null, $lte: now },
    reminderSent: false,
  });

  for (const task of reminderTasks) {
    const user = await User.findById(task.user);
    if (user) {
      await createNotificationIfEnabled(user, 'taskReminders', {
        type: 'task_reminder',
        title: 'Task Reminder',
        message: `Reminder: "${task.title}" is scheduled.`,
        relatedModel: 'Task',
        relatedId: task._id,
        scheduledFor: task.reminderAt,
      });
    }
    task.reminderSent = true;
    await task.save();
  }

  // 2. Mark overdue tasks (only when deadline has passed, never merely startTime)
  const activeTasks = await Task.find({
    status: { $in: ['Pending', 'In Progress'] },
  });

  for (const task of activeTasks) {
    const deadline = task.getDeadline();
    if (deadline < now) {
      task.status = 'Overdue';
      if (!task.overdueAlertSent) {
        const user = await User.findById(task.user);
        if (user) {
          await createNotificationIfEnabled(user, 'overdueAlerts', {
            type: 'task_overdue',
            title: 'Task Overdue',
            message: `Task "${task.title}" has passed its deadline and is now overdue.`,
            relatedModel: 'Task',
            relatedId: task._id,
          });
        }
        task.overdueAlertSent = true;
      }
      await task.save();
    } else if (deadline <= in24Hours && !task.deadlineAlertSent) {
      const user = await User.findById(task.user);
      if (user) {
        await createNotificationIfEnabled(user, 'taskDeadlines', {
          type: 'task_deadline',
          title: 'Upcoming Task Deadline',
          message: `Task "${task.title}" is due within 24 hours.`,
          relatedModel: 'Task',
          relatedId: task._id,
        });
      }
      task.deadlineAlertSent = true;
      await task.save();
    }
  }

  // 3. Hackathon registration & round reminders
  const hackathons = await Hackathon.find({
    status: { $in: ['Interested', 'Registered', 'In Progress'] },
  });

  for (const hack of hackathons) {
    let dirty = false;
    const user = await User.findById(hack.user);

    if (
      hack.regCloseDate &&
      !hack.regReminderSent &&
      hack.regCloseDate > now &&
      hack.regCloseDate <= in24Hours
    ) {
      if (user) {
        await createNotificationIfEnabled(user, 'hackathonReminders', {
          type: 'hackathon_reg',
          title: 'Hackathon Registration Closing',
          message: `Registration for "${hack.name}" closes within 24 hours.`,
          relatedModel: 'Hackathon',
          relatedId: hack._id,
        });
      }
      hack.regReminderSent = true;
      dirty = true;
    }

    for (const round of hack.rounds || []) {
      if (round.reminderAt && !round.reminderSent && round.reminderAt <= now) {
        if (user) {
          await createNotificationIfEnabled(user, 'hackathonReminders', {
            type: 'hackathon_round',
            title: `Hackathon Round Reminder: ${hack.name}`,
            message: `Round ${round.roundNumber} (${round.roundName}) reminder.`,
            relatedModel: 'Hackathon',
            relatedId: hack._id,
          });
        }
        round.reminderSent = true;
        dirty = true;
      }
    }

    if (dirty) {
      await hack.save();
    }
  }

  // 4. Project deadlines within 24h
  const projects = await Project.find({
    status: { $in: ['Planning', 'In Progress'] },
    expectedCompletionDate: { $ne: null, $gt: now, $lte: in24Hours },
    deadlineAlertSent: false,
  });

  for (const proj of projects) {
    const user = await User.findById(proj.user);
    if (user) {
      await createNotificationIfEnabled(user, 'projectDeadlines', {
        type: 'project_deadline',
        title: 'Upcoming Project Deadline',
        message: `Project "${proj.name}" is due within 24 hours.`,
        relatedModel: 'Project',
        relatedId: proj._id,
      });
    }
    proj.deadlineAlertSent = true;
    await proj.save();
  }
};

let cronTask = null;

const startReminderCron = () => {
  if (cronTask) return cronTask;
  cronTask = cron.schedule('* * * * *', async () => {
    try {
      await processScheduledReminders();
    } catch (err) {
      console.error('Reminder cron error:', err.message);
    }
  });
  console.log('Reminder cron scheduler started (every minute).');
  return cronTask;
};

module.exports = {
  startReminderCron,
  processScheduledReminders,
};
