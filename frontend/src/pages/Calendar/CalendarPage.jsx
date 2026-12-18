import React, { useEffect, useState, useCallback } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { toast } from 'react-toastify';
import api from '../../services/api';
import Modal from '../../components/Modal';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDateTime } from '../../utils/formatters';

const CalendarPage = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    category: 'General',
    taskDate: '',
    startTime: '',
    endTime: '',
    priority: 'Medium',
  });
  const [saving, setSaving] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/dashboard/calendar-events');
      setEvents(data.data.events || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load calendar events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleDateClick = (info) => {
    setTaskForm({
      title: '',
      description: '',
      category: 'General',
      taskDate: info.dateStr.slice(0, 10),
      startTime: '',
      endTime: '',
      priority: 'Medium',
    });
    setCreateOpen(true);
  };

  const handleEventClick = (info) => {
    setSelectedEvent({
      title: info.event.title,
      start: info.event.start,
      end: info.event.end,
      ...info.event.extendedProps,
    });
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    setSaving(true);
    try {
      await api.post('/tasks', taskForm);
      toast.success('Task added to calendar.');
      setCreateOpen(false);
      loadEvents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create task.');
    } finally {
      setSaving(false);
    }
  };

  const legend = [
    { label: 'Task (Active)', color: '#7DD3FC' },
    { label: 'Task (Completed)', color: '#BAE6FD' },
    { label: 'Task (Overdue)', color: '#FDE047' },
    { label: 'Reminder', color: '#FEF08A' },
    { label: 'Hackathon Deadline', color: '#D8B4FE' },
    { label: 'Hackathon Round', color: '#E9D5FF' },
    { label: 'Project Deadline', color: '#38BDF8' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Calendar</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Click any date to create a task, or click an event to inspect details.
        </p>
      </div>

      {/* Category Legend */}
      <div className="mylog-card p-3.5 flex flex-wrap gap-3">
        {legend.map((item) => (
          <div
            key={item.label}
            className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)]"
          >
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
            <span>{item.label}</span>
          </div>
        ))}
      </div>

      <div className="mylog-card p-4 sm:p-6">
        {loading ? (
          <LoadingSpinner />
        ) : (
          <FullCalendar
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right: 'dayGridMonth,timeGridWeek,timeGridDay',
            }}
            events={events}
            dateClick={handleDateClick}
            eventClick={handleEventClick}
            height="auto"
            dayMaxEvents={3}
          />
        )}
      </div>

      {/* Event Details Modal */}
      <Modal
        isOpen={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        title={selectedEvent?.title || 'Event Details'}
      >
        {selectedEvent && (
          <div className="space-y-3 text-sm">
            <div>
              <span className="text-xs text-[var(--text-secondary)]">Type: </span>
              <span className="font-semibold text-[var(--accent)]">{selectedEvent.recordType}</span>
            </div>
            <div>
              <span className="text-xs text-[var(--text-secondary)]">Date/Time: </span>
              <span>{formatDateTime(selectedEvent.start)}</span>
            </div>
            {selectedEvent.record?.description && (
              <p className="p-3 rounded-xl bg-[var(--bg-elevated)] text-xs whitespace-pre-wrap">
                {selectedEvent.record.description}
              </p>
            )}
            {selectedEvent.round && (
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)] space-y-1 text-xs">
                <div className="font-semibold">
                  Round {selectedEvent.round.roundNumber}: {selectedEvent.round.roundName}
                </div>
                <div>Status: {selectedEvent.round.status}</div>
                {selectedEvent.round.instructions && <div>{selectedEvent.round.instructions}</div>}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Create Task from Date Click */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title={`Create Task for ${taskForm.taskDate}`}
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Task Title *</label>
            <input
              type="text"
              value={taskForm.title}
              onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
              className="mylog-input"
              required
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Description</label>
            <textarea
              rows={2}
              value={taskForm.description}
              onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
              className="mylog-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Start Time</label>
              <input
                type="time"
                value={taskForm.startTime}
                onChange={(e) => setTaskForm({ ...taskForm, startTime: e.target.value })}
                className="mylog-input"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">End Time</label>
              <input
                type="time"
                value={taskForm.endTime}
                onChange={(e) => setTaskForm({ ...taskForm, endTime: e.target.value })}
                className="mylog-input"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Category</label>
              <input
                type="text"
                value={taskForm.category}
                onChange={(e) => setTaskForm({ ...taskForm, category: e.target.value })}
                className="mylog-input"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Priority</label>
              <select
                value={taskForm.priority}
                onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                className="mylog-input"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="mylog-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="mylog-btn-primary">
              {saving ? 'Saving...' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default CalendarPage;
