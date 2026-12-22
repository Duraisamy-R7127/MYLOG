import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Trophy,
  Plus,
  Search,
  ExternalLink,
  Calendar,
  Edit2,
  Trash2,
  Upload,
  Download,
  ArrowLeft,
  Bell,
} from 'lucide-react';
import { toast } from 'react-toastify';
import api, { downloadAuthedFile } from '../../services/api';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate, formatDateTime, formatFileSize, getStatusBadgeClass, toInputDate, toInputDateTime } from '../../utils/formatters';

const EMPTY_HACKATHON = {
  name: '',
  organizer: '',
  description: '',
  theme: '',
  problemStatement: '',
  track: '',
  type: 'Online',
  teamName: '',
  teamSize: 1,
  teamMembers: '',
  officialUrl: '',
  registrationUrl: '',
  submissionUrl: '',
  contactLink: '',
  regOpenDate: '',
  regCloseDate: '',
  eventStartDate: '',
  eventEndDate: '',
  prizeDetails: '',
  eligibility: '',
  venue: '',
  notes: '',
  status: 'Interested',
};

const EMPTY_ROUND = {
  roundNumber: 1,
  roundName: '',
  description: '',
  startDate: '',
  endDate: '',
  startTime: '',
  endTime: '',
  submissionDeadline: '',
  submissionLink: '',
  instructions: '',
  status: 'Upcoming',
  results: '',
  reminderAt: '',
};

const Hackathons = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [hackathons, setHackathons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [selectedHack, setSelectedHack] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingHack, setEditingHack] = useState(null);
  const [form, setForm] = useState(EMPTY_HACKATHON);
  const [saving, setSaving] = useState(false);

  const [roundModalOpen, setRoundModalOpen] = useState(false);
  const [editingRound, setEditingRound] = useState(null);
  const [roundForm, setRoundForm] = useState(EMPTY_ROUND);

  const fetchHackathons = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter !== 'All') params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const { data } = await api.get('/hackathons', { params });
      setHackathons(data.data.hackathons || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load hackathons.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    fetchHackathons();
  }, [fetchHackathons]);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      openCreate();
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const openCreate = () => {
    setEditingHack(null);
    setForm(EMPTY_HACKATHON);
    setFormOpen(true);
  };

  const openEdit = (h) => {
    setEditingHack(h);
    setForm({
      name: h.name || '',
      organizer: h.organizer || '',
      description: h.description || '',
      theme: h.theme || '',
      problemStatement: h.problemStatement || '',
      track: h.track || '',
      type: h.type || 'Online',
      teamName: h.teamName || '',
      teamSize: h.teamSize || 1,
      teamMembers: (h.teamMembers || []).join(', '),
      officialUrl: h.officialUrl || '',
      registrationUrl: h.registrationUrl || '',
      submissionUrl: h.submissionUrl || '',
      contactLink: h.contactLink || '',
      regOpenDate: toInputDate(h.regOpenDate),
      regCloseDate: toInputDate(h.regCloseDate),
      eventStartDate: toInputDate(h.eventStartDate),
      eventEndDate: toInputDate(h.eventEndDate),
      prizeDetails: h.prizeDetails || '',
      eligibility: h.eligibility || '',
      venue: h.venue || '',
      notes: h.notes || '',
      status: h.status || 'Interested',
    });
    setFormOpen(true);
  };

  const handleSaveHackathon = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Hackathon name is required.');
      return;
    }
    setSaving(true);
    try {
      let res;
      if (editingHack) {
        res = await api.put(`/hackathons/${editingHack._id}`, form);
        toast.success('Hackathon updated.');
      } else {
        res = await api.post('/hackathons', form);
        toast.success('Hackathon added.');
      }
      if (selectedHack && editingHack?._id === selectedHack._id) {
        setSelectedHack(res.data.data.hackathon);
      }
      setFormOpen(false);
      fetchHackathons();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save hackathon.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteHackathon = async (id) => {
    if (!window.confirm('Delete this hackathon and its rounds?')) return;
    try {
      await api.delete(`/hackathons/${id}`);
      toast.success('Hackathon deleted.');
      if (selectedHack?._id === id) setSelectedHack(null);
      fetchHackathons();
    } catch {
      toast.error('Failed to delete hackathon.');
    }
  };

  const openAddRound = () => {
    const nextNum = (selectedHack?.rounds?.length || 0) + 1;
    setEditingRound(null);
    setRoundForm({ ...EMPTY_ROUND, roundNumber: nextNum });
    setRoundModalOpen(true);
  };

  const openEditRound = (r) => {
    setEditingRound(r);
    setRoundForm({
      roundNumber: r.roundNumber || 1,
      roundName: r.roundName || '',
      description: r.description || '',
      startDate: toInputDate(r.startDate),
      endDate: toInputDate(r.endDate),
      startTime: r.startTime || '',
      endTime: r.endTime || '',
      submissionDeadline: toInputDateTime(r.submissionDeadline),
      submissionLink: r.submissionLink || '',
      instructions: r.instructions || '',
      status: r.status || 'Upcoming',
      results: r.results || '',
      reminderAt: toInputDateTime(r.reminderAt),
    });
    setRoundModalOpen(true);
  };

  const handleSaveRound = async (e) => {
    e.preventDefault();
    if (!roundForm.roundName.trim()) {
      toast.error('Round name is required.');
      return;
    }
    try {
      const payload = {
        ...roundForm,
        submissionDeadline: roundForm.submissionDeadline
          ? new Date(roundForm.submissionDeadline).toISOString()
          : null,
        reminderAt: roundForm.reminderAt ? new Date(roundForm.reminderAt).toISOString() : null,
      };
      let res;
      if (editingRound) {
        res = await api.put(`/hackathons/${selectedHack._id}/rounds/${editingRound._id}`, payload);
        toast.success('Round updated.');
      } else {
        res = await api.post(`/hackathons/${selectedHack._id}/rounds`, payload);
        toast.success('Round added.');
      }
      setSelectedHack(res.data.data.hackathon);
      setRoundModalOpen(false);
      fetchHackathons();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save round.');
    }
  };

  const handleDeleteRound = async (roundId) => {
    if (!window.confirm('Remove this round?')) return;
    try {
      const res = await api.delete(`/hackathons/${selectedHack._id}/rounds/${roundId}`);
      setSelectedHack(res.data.data.hackathon);
      toast.success('Round removed.');
      fetchHackathons();
    } catch {
      toast.error('Failed to remove round.');
    }
  };

  const handleDocUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !selectedHack) return;
    const fd = new FormData();
    fd.append('document', file);
    try {
      const res = await api.post(`/hackathons/${selectedHack._id}/documents`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSelectedHack(res.data.data.hackathon);
      toast.success('Document uploaded.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed.');
    }
    e.target.value = '';
  };

  const handleDeleteDoc = async (docId) => {
    try {
      const res = await api.delete(`/hackathons/${selectedHack._id}/documents/${docId}`);
      setSelectedHack(res.data.data.hackathon);
      toast.success('Document deleted.');
    } catch {
      toast.error('Failed to delete document.');
    }
  };

  const getNextDeadline = (h) => {
    const now = new Date();
    const candidates = [];
    if (h.regCloseDate && new Date(h.regCloseDate) >= now) {
      candidates.push({ label: 'Reg Closes', date: h.regCloseDate });
    }
    (h.rounds || []).forEach((r) => {
      const d = r.submissionDeadline || r.endDate || r.startDate;
      if (d && new Date(d) >= now) candidates.push({ label: `R${r.roundNumber}`, date: d });
    });
    candidates.sort((a, b) => new Date(a.date) - new Date(b.date));
    return candidates[0] || null;
  };

  // Detailed Hackathon View
  if (selectedHack) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            onClick={() => setSelectedHack(null)}
            className="mylog-btn-secondary flex items-center gap-2 text-xs"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Hackathons
          </button>
          <div className="flex gap-2">
            <button onClick={() => openEdit(selectedHack)} className="mylog-btn-secondary flex items-center gap-1.5 text-xs">
              <Edit2 className="w-3.5 h-3.5" /> Edit
            </button>
            <button
              onClick={() => handleDeleteHackathon(selectedHack._id)}
              className="px-3 py-2 rounded-xl bg-red-500/15 text-red-400 border border-red-500/30 text-xs font-medium cursor-pointer"
            >
              Delete
            </button>
          </div>
        </div>

        {/* Overview Card */}
        <div className="mylog-card p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className={`px-2.5 py-0.5 rounded-full text-xs border ${getStatusBadgeClass(selectedHack.status)}`}>
                {selectedHack.status}
              </span>
              <h1 className="text-2xl font-bold mt-2">{selectedHack.name}</h1>
              <p className="text-sm text-[var(--text-secondary)]">
                {selectedHack.organizer || 'Independent'} • {selectedHack.type}
                {selectedHack.venue ? ` • ${selectedHack.venue}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedHack.officialUrl && (
                <a href={selectedHack.officialUrl} target="_blank" rel="noreferrer" className="mylog-btn-secondary text-xs flex items-center gap-1">
                  Website <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {selectedHack.registrationUrl && (
                <a href={selectedHack.registrationUrl} target="_blank" rel="noreferrer" className="mylog-btn-secondary text-xs flex items-center gap-1">
                  Register <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {selectedHack.submissionUrl && (
                <a href={selectedHack.submissionUrl} target="_blank" rel="noreferrer" className="mylog-btn-primary text-xs flex items-center gap-1">
                  Submit <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          {selectedHack.description && <p className="text-sm text-[var(--text-secondary)]">{selectedHack.description}</p>}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 text-xs">
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)]">
              <div className="text-[var(--text-secondary)]">Registration Window</div>
              <div className="font-medium mt-1">
                {formatDate(selectedHack.regOpenDate)} → {formatDate(selectedHack.regCloseDate)}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)]">
              <div className="text-[var(--text-secondary)]">Event Dates</div>
              <div className="font-medium mt-1">
                {formatDate(selectedHack.eventStartDate)} → {formatDate(selectedHack.eventEndDate)}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)]">
              <div className="text-[var(--text-secondary)]">Team</div>
              <div className="font-medium mt-1">
                {selectedHack.teamName || 'Solo'} ({selectedHack.teamSize} members)
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)]">
              <div className="text-[var(--text-secondary)]">Theme / Track</div>
              <div className="font-medium mt-1">
                {selectedHack.theme || '—'} {selectedHack.track ? `/ ${selectedHack.track}` : ''}
              </div>
            </div>
          </div>
        </div>

        {/* Rounds Section */}
        <div className="mylog-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Hackathon Rounds</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Track round deadlines, submission links, reminders, and results.
              </p>
            </div>
            <button onClick={openAddRound} className="mylog-btn-primary flex items-center gap-1.5 text-xs">
              <Plus className="w-4 h-4" /> Add Round
            </button>
          </div>

          {(!selectedHack.rounds || selectedHack.rounds.length === 0) ? (
            <p className="text-sm text-[var(--text-secondary)] py-6 text-center">
              No rounds added yet. Add Round 1 – Idea Submission to get started.
            </p>
          ) : (
            <div className="space-y-3">
              {[...selectedHack.rounds]
                .sort((a, b) => a.roundNumber - b.roundNumber)
                .map((r) => (
                  <div key={r._id} className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-bold">
                          Round {r.roundNumber}
                        </span>
                        <h3 className="font-semibold text-sm">{r.roundName}</h3>
                        <span className={`px-2 py-0.5 rounded-full text-[11px] border ${getStatusBadgeClass(r.status)}`}>
                          {r.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEditRound(r)} className="p-1.5 rounded-lg hover:text-[var(--accent)] cursor-pointer">
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDeleteRound(r._id)} className="p-1.5 rounded-lg hover:text-red-400 cursor-pointer">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    {r.description && <p className="text-xs text-[var(--text-secondary)]">{r.description}</p>}
                    <div className="flex flex-wrap gap-4 text-xs text-[var(--text-secondary)]">
                      {r.submissionDeadline && (
                        <span>Deadline: <strong className="text-[var(--text-primary)]">{formatDateTime(r.submissionDeadline)}</strong></span>
                      )}
                      {r.reminderAt && (
                        <span className="flex items-center gap-1 text-amber-400">
                          <Bell className="w-3 h-3" /> {formatDateTime(r.reminderAt)}
                        </span>
                      )}
                      {r.submissionLink && (
                        <a href={r.submissionLink} target="_blank" rel="noreferrer" className="text-[var(--accent)] hover:underline flex items-center gap-1">
                          Submission Link <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    {r.results && (
                      <div className="text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-lg">
                        Results / Remarks: {r.results}
                      </div>
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>

        {/* Documents Section */}
        <div className="mylog-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Uploaded Documents</h2>
            <label className="mylog-btn-secondary flex items-center gap-1.5 text-xs cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Upload Document
              <input type="file" className="hidden" onChange={handleDocUpload} />
            </label>
          </div>
          {(!selectedHack.documents || selectedHack.documents.length === 0) ? (
            <p className="text-xs text-[var(--text-secondary)]">No documents uploaded.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {selectedHack.documents.map((doc) => (
                <div key={doc._id} className="p-3 rounded-xl bg-[var(--bg-elevated)] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-medium truncate">{doc.originalName}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">{formatFileSize(doc.fileSize)}</div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() =>
                        downloadAuthedFile(
                          `/hackathons/${selectedHack._id}/documents/${doc._id}/download`,
                          doc.originalName
                        ).catch((err) => toast.error(err.response?.data?.message || 'Failed to download document.'))
                      }
                      className="p-1.5 text-[var(--accent)] hover:bg-[var(--bg-card)] rounded-lg cursor-pointer"
                      title="Download"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteDoc(doc._id)}
                      className="p-1.5 text-[var(--text-secondary)] hover:text-red-400 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Round Modal */}
        <Modal
          isOpen={roundModalOpen}
          onClose={() => setRoundModalOpen(false)}
          title={editingRound ? 'Edit Round' : 'Add Round'}
        >
          <form onSubmit={handleSaveRound} className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Round #</label>
                <input
                  type="number"
                  min={1}
                  value={roundForm.roundNumber}
                  onChange={(e) => setRoundForm({ ...roundForm, roundNumber: Number(e.target.value) })}
                  className="mylog-input"
                  required
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Round Name *</label>
                <input
                  type="text"
                  value={roundForm.roundName}
                  onChange={(e) => setRoundForm({ ...roundForm, roundName: e.target.value })}
                  placeholder="Idea Submission, Prototype..."
                  className="mylog-input"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Description</label>
              <textarea
                rows={2}
                value={roundForm.description}
                onChange={(e) => setRoundForm({ ...roundForm, description: e.target.value })}
                className="mylog-input"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Start Date</label>
                <input type="date" value={roundForm.startDate} onChange={(e) => setRoundForm({ ...roundForm, startDate: e.target.value })} className="mylog-input" />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">End Date</label>
                <input type="date" value={roundForm.endDate} onChange={(e) => setRoundForm({ ...roundForm, endDate: e.target.value })} className="mylog-input" />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Submission Deadline</label>
                <input type="datetime-local" value={roundForm.submissionDeadline} onChange={(e) => setRoundForm({ ...roundForm, submissionDeadline: e.target.value })} className="mylog-input" />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Reminder Date & Time</label>
                <input type="datetime-local" value={roundForm.reminderAt} onChange={(e) => setRoundForm({ ...roundForm, reminderAt: e.target.value })} className="mylog-input" />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Submission Link</label>
                <input type="text" value={roundForm.submissionLink} onChange={(e) => setRoundForm({ ...roundForm, submissionLink: e.target.value })} className="mylog-input" />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Status</label>
                <select value={roundForm.status} onChange={(e) => setRoundForm({ ...roundForm, status: e.target.value })} className="mylog-input">
                  <option value="Upcoming">Upcoming</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Submitted">Submitted</option>
                  <option value="Qualified">Qualified</option>
                  <option value="Not Selected">Not Selected</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Instructions</label>
              <textarea rows={2} value={roundForm.instructions} onChange={(e) => setRoundForm({ ...roundForm, instructions: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Results / Remarks</label>
              <input type="text" value={roundForm.results} onChange={(e) => setRoundForm({ ...roundForm, results: e.target.value })} className="mylog-input" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRoundModalOpen(false)} className="mylog-btn-secondary">Cancel</button>
              <button type="submit" className="mylog-btn-primary">Save Round</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Hackathons</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Track competitions, team details, registration deadlines, and round-by-round progress.
          </p>
        </div>
        <button onClick={openCreate} className="mylog-btn-primary flex items-center gap-2 self-start">
          <Plus className="w-4 h-4" /> Add Hackathon
        </button>
      </div>

      {/* Search & Status Filter */}
      <div className="mylog-card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search hackathons, organizers, themes..."
            className="mylog-input pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="mylog-input sm:w-52"
        >
          <option value="All">All Statuses</option>
          <option value="Interested">Interested</option>
          <option value="Registered">Registered</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
          <option value="Not Selected">Not Selected</option>
          <option value="Won">Won</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : hackathons.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="No hackathons yet"
          description="Add your first hackathon to track rounds, deadlines, team members, and submissions."
          actionLabel="Add Hackathon"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {hackathons.map((h, idx) => {
            const nextDl = getNextDeadline(h);
            return (
              <div
                key={h._id}
                onClick={() => setSelectedHack(h)}
                className={`mylog-card mylog-card-interactive p-5 cursor-pointer flex flex-col justify-between gap-4 ${
                  idx % 3 === 0 ? 'mylog-card-lavender' : idx % 3 === 1 ? 'mylog-card-sky' : 'mylog-card-yellow'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-medium text-[var(--accent)]">{h.type}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${getStatusBadgeClass(h.status)}`}>
                      {h.status}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold truncate">{h.name}</h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5 truncate">
                    {h.organizer || 'Organizer not specified'}
                  </p>
                </div>

                <div className="space-y-1.5 text-xs text-[var(--text-secondary)] pt-3 border-t border-[var(--border-subtle)]">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[var(--accent)]" /> Event Dates
                    </span>
                    <span>{formatDate(h.eventStartDate)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Next Deadline</span>
                    <span className="text-[var(--text-primary)] font-medium">
                      {nextDl ? `${nextDl.label}: ${formatDate(nextDl.date)}` : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Rounds</span>
                    <span>{h.rounds?.length || 0} configured</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Hackathon Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingHack ? 'Edit Hackathon' : 'Add Hackathon'}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSaveHackathon} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Hackathon Name *</label>
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mylog-input" required />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Organizer Name</label>
              <input type="text" value={form.organizer} onChange={(e) => setForm({ ...form, organizer: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Type</label>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="mylog-input">
                <option value="Online">Online</option>
                <option value="Offline">Offline</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="mylog-input">
                <option value="Interested">Interested</option>
                <option value="Registered">Registered</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Not Selected">Not Selected</option>
                <option value="Won">Won</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Theme</label>
              <input type="text" value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Track</label>
              <input type="text" value={form.track} onChange={(e) => setForm({ ...form, track: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Team Name</label>
              <input type="text" value={form.teamName} onChange={(e) => setForm({ ...form, teamName: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Team Size</label>
              <input type="number" min={1} value={form.teamSize} onChange={(e) => setForm({ ...form, teamSize: Number(e.target.value) })} className="mylog-input" />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Team Members (comma separated)</label>
            <input type="text" value={form.teamMembers} onChange={(e) => setForm({ ...form, teamMembers: e.target.value })} className="mylog-input" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Reg Opening Date</label>
              <input type="date" value={form.regOpenDate} onChange={(e) => setForm({ ...form, regOpenDate: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Reg Closing Date</label>
              <input type="date" value={form.regCloseDate} onChange={(e) => setForm({ ...form, regCloseDate: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Event Start Date</label>
              <input type="date" value={form.eventStartDate} onChange={(e) => setForm({ ...form, eventStartDate: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Event End Date</label>
              <input type="date" value={form.eventEndDate} onChange={(e) => setForm({ ...form, eventEndDate: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Official Website URL</label>
              <input type="text" value={form.officialUrl} onChange={(e) => setForm({ ...form, officialUrl: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Registration URL</label>
              <input type="text" value={form.registrationUrl} onChange={(e) => setForm({ ...form, registrationUrl: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Submission URL</label>
              <input type="text" value={form.submissionUrl} onChange={(e) => setForm({ ...form, submissionUrl: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Venue / Location</label>
              <input type="text" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} className="mylog-input" />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Description / Problem Statement</label>
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mylog-input" />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Prize Details & Notes</label>
            <textarea rows={2} value={form.prizeDetails} onChange={(e) => setForm({ ...form, prizeDetails: e.target.value })} className="mylog-input" />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="mylog-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="mylog-btn-primary">
              {saving ? 'Saving...' : editingHack ? 'Update Hackathon' : 'Save Hackathon'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Hackathons;
