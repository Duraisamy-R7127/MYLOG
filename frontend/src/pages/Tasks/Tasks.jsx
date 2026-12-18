import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  CheckCircle2,
  Circle,
  Edit2,
  Trash2,
  Eye,
  Clock,
  Bell,
  CheckSquare,
} from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../../services/api';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate, formatDateTime, getStatusBadgeClass, toInputDate, toInputDateTime } from '../../utils/formatters';

const EMPTY_FORM = {
  title: '',
  description: '',
  category: 'General',
  taskDate: new Date().toISOString().slice(0, 10),
  startTime: '',
  endTime: '',
  priority: 'Medium',
  reminderAt: '',
  notes: '',
  status: 'Pending',
};

const Tasks = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [sortBy, setSortBy] = useState('deadline_asc');

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [detailTask, setDetailTask] = useState(null);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (activeTab !== 'all') params.view = activeTab;
      if (statusFilter !== 'All') params.status = statusFilter;
      if (priorityFilter !== 'All') params.priority = priorityFilter;
      if (dateFilter) params.date = dateFilter;
      if (search.trim()) params.search = search.trim();
      if (sortBy) params.sort = sortBy;

      const { data } = await api.get('/tasks', { params });
      setTasks(data.data.tasks || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load tasks.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, statusFilter, priorityFilter, dateFilter, search, sortBy]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      openCreate();
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const openCreate = () => {
    setEditingTask(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (task) => {
    setEditingTask(task);
    setForm({
      title: task.title || '',
      description: task.description || '',
      category: task.category || 'General',
      taskDate: toInputDate(task.taskDate),
      startTime: task.startTime || '',
      endTime: task.endTime || '',
      priority: task.priority || 'Medium',
      reminderAt: toInputDateTime(task.reminderAt),
      notes: task.notes || '',
      status: task.status === 'Overdue' ? 'Pending' : task.status || 'Pending',
    });
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.taskDate) {
      toast.error('Task title and date are required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        reminderAt: form.reminderAt ? new Date(form.reminderAt).toISOString() : null,
      };
      if (editingTask) {
        await api.put(`/tasks/${editingTask._id}`, payload);
        toast.success('Task updated.');
      } else {
        await api.post('/tasks', payload);
        toast.success('Task created.');
      }
      setFormOpen(false);
      fetchTasks();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save task.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleComplete = async (task) => {
    const nextStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
    try {
      await api.put(`/tasks/${task._id}`, { status: nextStatus });
      toast.success(nextStatus === 'Completed' ? 'Task marked as completed.' : 'Task marked as pending.');
      fetchTasks();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update task.');
    }
  };

  const handlePriorityChange = async (task, priority) => {
    try {
      await api.put(`/tasks/${task._id}`, { priority });
      fetchTasks();
    } catch {
      toast.error('Failed to change priority.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${id}`);
      toast.success('Task deleted.');
      fetchTasks();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete task.');
    }
  };

  const tabs = [
    { id: 'all', label: 'All Tasks' },
    { id: 'today', label: "Today's Tasks" },
    { id: 'upcoming', label: 'Upcoming' },
    { id: 'completed', label: 'Completed' },
    { id: 'overdue', label: 'Overdue' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Today&apos;s Works</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Manage daily schedules, priorities, reminders, and deadlines.
          </p>
        </div>
        <button onClick={openCreate} className="mylog-btn-primary flex items-center gap-2 self-start">
          <Plus className="w-4 h-4" /> Add Task
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === t.id
                ? 'bg-gradient-to-r from-[#BAE6FD] via-[#E9D5FF] to-[#FEF08A] text-slate-800 border border-[#7DD3FC] shadow-sm'
                : 'bg-white/90 text-slate-600 border border-[#BAE6FD] hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="mylog-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
            className="mylog-input pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="mylog-input"
        >
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
          <option value="Overdue">Overdue</option>
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="mylog-input"
        >
          <option value="All">All Priorities</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="mylog-input"
        />
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="mylog-input">
          <option value="deadline_asc">Sort: Earliest Deadline</option>
          <option value="deadline_desc">Sort: Latest Deadline</option>
          <option value="priority">Sort: Priority</option>
        </select>
      </div>

      {/* Task List */}
      {loading ? (
        <LoadingSpinner />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks found"
          description="Create your first task or adjust your filters to see matching items."
          actionLabel="Add New Task"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tasks.map((task, idx) => (
            <div
              key={task._id}
              className={`mylog-card mylog-card-interactive p-5 flex flex-col justify-between gap-4 relative overflow-hidden ${
                idx % 3 === 0 ? 'mylog-card-sky' : idx % 3 === 1 ? 'mylog-card-lavender' : 'mylog-card-yellow'
              }`}
            >
              <span
                className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                  task.priority === 'High'
                    ? 'bg-[#FDE047]'
                    : task.priority === 'Medium'
                    ? 'bg-[#C084FC]'
                    : 'bg-[#7DD3FC]'
                }`}
              />
              <div className="flex items-start gap-3">
                <button
                  onClick={() => handleToggleComplete(task)}
                  className="mt-0.5 text-[var(--accent)] hover:scale-110 transition cursor-pointer"
                  title={task.status === 'Completed' ? 'Mark as Pending' : 'Mark as Completed'}
                >
                  {task.status === 'Completed' ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <Circle className="w-5 h-5 text-[var(--text-secondary)]" />
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      className={`font-semibold text-base truncate ${
                        task.status === 'Completed' ? 'line-through text-[var(--text-secondary)]' : ''
                      }`}
                    >
                      {task.title}
                    </h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border shrink-0 ${getStatusBadgeClass(
                        task.status
                      )}`}
                    >
                      {task.status}
                    </span>
                  </div>
                  {task.description && (
                    <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">
                      {task.description}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 mt-3 text-xs text-[var(--text-secondary)]">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
                      {formatDate(task.taskDate)}
                      {task.startTime && ` (${task.startTime}${task.endTime ? `–${task.endTime}` : ''})`}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] text-[11px]">
                      {task.category}
                    </span>
                    {task.reminderAt && (
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEF9C3] text-[#854D0E] border border-[#FDE047] font-semibold">
                        <Bell className="w-3 h-3" /> Reminder
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)]">
                <select
                  value={task.priority}
                  onChange={(e) => handlePriorityChange(task, e.target.value)}
                  className={`text-xs font-medium px-2.5 py-1 rounded-lg border bg-transparent cursor-pointer ${getStatusBadgeClass(
                    task.priority
                  )}`}
                >
                  <option value="High">High Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="Low">Low Priority</option>
                </select>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setDetailTask(task)}
                    className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                    title="View details"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => openEdit(task)}
                    className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(task._id)}
                    className="p-2 rounded-lg text-slate-500 hover:text-[#854D0E] hover:bg-[#FEF9C3] cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingTask ? 'Edit Task' : 'Add New Task'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Task Title *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="mylog-input"
              required
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Detailed Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mylog-input"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Category</label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="Study, Assignment, Personal..."
                className="mylog-input"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Task Date *</label>
              <input
                type="date"
                value={form.taskDate}
                onChange={(e) => setForm({ ...form, taskDate: e.target.value })}
                className="mylog-input"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Start Time</label>
              <input
                type="time"
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="mylog-input"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">End Time</label>
              <input
                type="time"
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="mylog-input"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="mylog-input"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="mylog-input"
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Reminder Date & Time</label>
            <input
              type="datetime-local"
              value={form.reminderAt}
              onChange={(e) => setForm({ ...form, reminderAt: e.target.value })}
              className="mylog-input"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="mylog-input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setFormOpen(false)} className="mylog-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="mylog-btn-primary disabled:opacity-60">
              {saving ? 'Saving...' : editingTask ? 'Update Task' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Task Detail Modal */}
      <Modal
        isOpen={Boolean(detailTask)}
        onClose={() => setDetailTask(null)}
        title={detailTask?.title || 'Task Details'}
      >
        {detailTask && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <span className={`px-2.5 py-0.5 rounded-full text-xs border ${getStatusBadgeClass(detailTask.status)}`}>
                {detailTask.status}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs border ${getStatusBadgeClass(detailTask.priority)}`}>
                {detailTask.priority} Priority
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                {detailTask.category}
              </span>
            </div>
            <div>
              <div className="text-xs text-[var(--text-secondary)] mb-1">Description</div>
              <p className="whitespace-pre-wrap">{detailTask.description || 'No description provided.'}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-xs text-[var(--text-secondary)]">Date</div>
                <div className="font-medium">{formatDate(detailTask.taskDate)}</div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-secondary)]">Time</div>
                <div className="font-medium">
                  {detailTask.startTime ? `${detailTask.startTime} – ${detailTask.endTime || '—'}` : 'All day'}
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-secondary)]">Reminder</div>
                <div className="font-medium">{detailTask.reminderAt ? formatDateTime(detailTask.reminderAt) : 'None'}</div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-secondary)]">Completed At</div>
                <div className="font-medium">{detailTask.completedAt ? formatDateTime(detailTask.completedAt) : '—'}</div>
              </div>
            </div>
            {detailTask.notes && (
              <div>
                <div className="text-xs text-[var(--text-secondary)] mb-1">Notes</div>
                <p className="p-3 rounded-xl bg-[var(--bg-elevated)] whitespace-pre-wrap">{detailTask.notes}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Tasks;
