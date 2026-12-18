import React, { useState } from 'react';
import { Bell, Check, CheckCheck, Trash2, ShieldAlert } from 'lucide-react';
import { toast } from 'react-toastify';
import { useNotifications } from '../../context/NotificationContext';
import EmptyState from '../../components/EmptyState';
import { formatDateTime } from '../../utils/formatters';

const Notifications = () => {
  const { notifications, unreadCount, markAsRead, markAllRead, deleteNotification } = useNotifications();
  const [filter, setFilter] = useState('all');

  const filtered = notifications.filter((n) => {
    if (filter === 'unread') return !n.isRead;
    if (filter !== 'all') return n.type === filter;
    return true;
  });

  const handleMarkAll = async () => {
    try {
      await markAllRead();
      toast.success('All notifications marked as read.');
    } catch {
      toast.error('Failed to mark all as read.');
    }
  };

  const requestBrowserPermission = async () => {
    if (!('Notification' in window)) {
      toast.error('This browser does not support desktop notifications.');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      toast.success('Browser notifications enabled.');
    } else {
      toast.info('Browser notification permission was not granted.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            Notifications
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 text-xs rounded-full bg-[#FEF08A] text-[#854D0E] border border-[#FDE047] font-extrabold">
                {unreadCount} unread
              </span>
            )}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Task reminders, overdue alerts, hackathon deadlines, and project updates.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {'Notification' in window && Notification.permission !== 'granted' && (
            <button onClick={requestBrowserPermission} className="mylog-btn-secondary text-xs">
              Enable Browser Alerts
            </button>
          )}
          {unreadCount > 0 && (
            <button onClick={handleMarkAll} className="mylog-btn-primary flex items-center gap-1.5 text-xs">
              <CheckCheck className="w-4 h-4" /> Mark All Read
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: 'All' },
          { id: 'unread', label: 'Unread' },
          { id: 'task_reminder', label: 'Task Reminders' },
          { id: 'task_overdue', label: 'Overdue Alerts' },
          { id: 'hackathon_round', label: 'Hackathons' },
          { id: 'project_deadline', label: 'Projects' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
              filter === f.id
                ? 'bg-gradient-to-r from-[#BAE6FD] via-[#E9D5FF] to-[#FEF08A] text-slate-800 border border-[#7DD3FC] shadow-sm'
                : 'bg-white/90 text-slate-600 border border-[#BAE6FD]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications"
          description="You're all caught up! Scheduled reminders and deadline alerts will appear here."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => (
            <div
              key={n._id}
              className={`mylog-card mylog-card-interactive p-4 flex items-start justify-between gap-4 ${
                !n.isRead ? 'mylog-card-yellow border-[#FDE047]' : 'bg-white/90'
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                    n.type === 'task_overdue' || !n.isRead
                      ? 'bg-[#FEF9C3] text-[#854D0E] border-[#FDE047]'
                      : 'bg-[#E0F2FE] text-[#0284C7] border-[#BAE6FD]'
                  }`}
                >
                  {n.type === 'task_overdue' ? (
                    <ShieldAlert className="w-4 h-4" />
                  ) : (
                    <Bell className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold">{n.title}</h3>
                    {!n.isRead && (
                      <span className="w-2 h-2 rounded-full bg-[var(--accent)]" title="Unread" />
                    )}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">{n.message}</p>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-1.5">
                    {formatDateTime(n.createdAt)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {!n.isRead && (
                  <button
                    onClick={() => markAsRead(n._id)}
                    className="p-2 rounded-lg text-[var(--accent)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                    title="Mark as read"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                )}
                  <button
                    onClick={() => deleteNotification(n._id)}
                    className="p-2 rounded-lg text-slate-500 hover:text-[#854D0E] hover:bg-[#FEF9C3] cursor-pointer"
                    title="Delete"
                  >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Notifications;
