import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FolderKanban,
  Plus,
  Search,
  ExternalLink,
  ArrowLeft,
  Edit2,
  Trash2,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../../services/api';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate, getStatusBadgeClass, toInputDate } from '../../utils/formatters';

const EMPTY_PROJECT = {
  name: '',
  description: '',
  category: 'Academic',
  type: 'Individual',
  teamName: '',
  teamMembers: '',
  technologies: '',
  githubUrl: '',
  liveDemoUrl: '',
  docsUrl: '',
  startDate: '',
  expectedCompletionDate: '',
  priority: 'Medium',
  status: 'Planning',
  notes: '',
  useDefaultLevels: true,
};

const Projects = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [selectedProj, setSelectedProj] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingProj, setEditingProj] = useState(null);
  const [form, setForm] = useState(EMPTY_PROJECT);
  const [saving, setSaving] = useState(false);

  const [newLevelName, setNewLevelName] = useState('');
  const [taskInputs, setTaskInputs] = useState({});

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter !== 'All') params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const { data } = await api.get('/projects', { params });
      setProjects(data.data.projects || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load projects.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      openCreate();
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const openCreate = () => {
    setEditingProj(null);
    setForm(EMPTY_PROJECT);
    setFormOpen(true);
  };

  const openEdit = (p) => {
    setEditingProj(p);
    setForm({
      name: p.name || '',
      description: p.description || '',
      category: p.category || 'Academic',
      type: p.type || 'Individual',
      teamName: p.teamName || '',
      teamMembers: (p.teamMembers || []).join(', '),
      technologies: (p.technologies || []).join(', '),
      githubUrl: p.githubUrl || '',
      liveDemoUrl: p.liveDemoUrl || '',
      docsUrl: p.docsUrl || '',
      startDate: toInputDate(p.startDate),
      expectedCompletionDate: toInputDate(p.expectedCompletionDate),
      priority: p.priority || 'Medium',
      status: p.status || 'Planning',
      notes: p.notes || '',
      useDefaultLevels: false,
    });
    setFormOpen(true);
  };

  const handleSaveProject = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Project name is required.');
      return;
    }
    setSaving(true);
    try {
      let res;
      if (editingProj) {
        res = await api.put(`/projects/${editingProj._id}`, form);
        toast.success('Project updated.');
      } else {
        res = await api.post('/projects', form);
        toast.success('Project created.');
      }
      if (selectedProj && editingProj?._id === selectedProj._id) {
        setSelectedProj(res.data.data.project);
      }
      setFormOpen(false);
      fetchProjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProject = async (id) => {
    if (!window.confirm('Delete this project?')) return;
    try {
      await api.delete(`/projects/${id}`);
      toast.success('Project deleted.');
      if (selectedProj?._id === id) setSelectedProj(null);
      fetchProjects();
    } catch {
      toast.error('Failed to delete project.');
    }
  };

  const handleAddLevel = async (e) => {
    e.preventDefault();
    if (!newLevelName.trim()) return;
    try {
      const res = await api.post(`/projects/${selectedProj._id}/levels`, { name: newLevelName.trim() });
      setSelectedProj(res.data.data.project);
      setNewLevelName('');
      toast.success('Level added.');
      fetchProjects();
    } catch {
      toast.error('Failed to add level.');
    }
  };

  const handleLevelStatusChange = async (level, status) => {
    try {
      const res = await api.put(`/projects/${selectedProj._id}/levels/${level._id}`, { status });
      setSelectedProj(res.data.data.project);
      fetchProjects();
    } catch {
      toast.error('Failed to update level.');
    }
  };

  const handleRenameLevel = async (level) => {
    const nextName = window.prompt('Rename level:', level.name);
    if (!nextName || !nextName.trim()) return;
    try {
      const res = await api.put(`/projects/${selectedProj._id}/levels/${level._id}`, {
        name: nextName.trim(),
      });
      setSelectedProj(res.data.data.project);
      fetchProjects();
    } catch {
      toast.error('Failed to rename level.');
    }
  };

  const handleDeleteLevel = async (levelId) => {
    if (!window.confirm('Delete this level?')) return;
    try {
      const res = await api.delete(`/projects/${selectedProj._id}/levels/${levelId}`);
      setSelectedProj(res.data.data.project);
      fetchProjects();
    } catch {
      toast.error('Failed to delete level.');
    }
  };

  const handleMoveLevel = async (index, dir) => {
    const sorted = [...selectedProj.levels].sort((a, b) => a.order - b.order);
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;
    [sorted[index], sorted[targetIdx]] = [sorted[targetIdx], sorted[index]];
    try {
      const res = await api.put(`/projects/${selectedProj._id}/levels/reorder`, {
        levelIds: sorted.map((l) => l._id),
      });
      setSelectedProj(res.data.data.project);
    } catch {
      toast.error('Failed to reorder levels.');
    }
  };

  const handleAddLevelTask = async (levelId) => {
    const title = (taskInputs[levelId] || '').trim();
    if (!title) return;
    try {
      const res = await api.post(`/projects/${selectedProj._id}/levels/${levelId}/tasks`, { title });
      setSelectedProj(res.data.data.project);
      setTaskInputs((prev) => ({ ...prev, [levelId]: '' }));
      fetchProjects();
    } catch {
      toast.error('Failed to add task.');
    }
  };

  const handleToggleLevelTask = async (levelId, task) => {
    try {
      const res = await api.put(`/projects/${selectedProj._id}/levels/${levelId}/tasks/${task._id}`, {
        completed: !task.completed,
      });
      setSelectedProj(res.data.data.project);
      fetchProjects();
    } catch {
      toast.error('Failed to update task.');
    }
  };

  const handleDeleteLevelTask = async (levelId, taskId) => {
    try {
      const res = await api.delete(`/projects/${selectedProj._id}/levels/${levelId}/tasks/${taskId}`);
      setSelectedProj(res.data.data.project);
      fetchProjects();
    } catch {
      toast.error('Failed to delete task.');
    }
  };

  if (selectedProj) {
    const sortedLevels = [...(selectedProj.levels || [])].sort((a, b) => a.order - b.order);
    const completedLevels = sortedLevels.filter((l) => l.status === 'Completed').length;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            onClick={() => setSelectedProj(null)}
            className="mylog-btn-secondary flex items-center gap-2 text-xs"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Projects
          </button>
          <div className="flex gap-2">
            <button onClick={() => openEdit(selectedProj)} className="mylog-btn-secondary flex items-center gap-1.5 text-xs">
              <Edit2 className="w-3.5 h-3.5" /> Edit Project
            </button>
            <button
              onClick={() => handleDeleteProject(selectedProj._id)}
              className="px-3 py-2 rounded-xl bg-red-500/15 text-red-400 border border-red-500/30 text-xs font-medium cursor-pointer"
            >
              Delete
            </button>
          </div>
        </div>

        {/* Project Summary */}
        <div className="mylog-card p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className={`px-2.5 py-0.5 rounded-full text-xs border ${getStatusBadgeClass(selectedProj.status)}`}>
                {selectedProj.status}
              </span>
              <h1 className="text-2xl font-bold mt-2">{selectedProj.name}</h1>
              <p className="text-sm text-[var(--text-secondary)] mt-1">{selectedProj.description}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedProj.githubUrl && (
                <a href={selectedProj.githubUrl} target="_blank" rel="noreferrer" className="mylog-btn-secondary text-xs flex items-center gap-1">
                  GitHub <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {selectedProj.liveDemoUrl && (
                <a href={selectedProj.liveDemoUrl} target="_blank" rel="noreferrer" className="mylog-btn-primary text-xs flex items-center gap-1">
                  Live Demo <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-secondary)]">
                Overall Progress ({completedLevels}/{sortedLevels.length} levels completed)
              </span>
              <span className="font-bold text-[var(--accent)]">{selectedProj.overallProgress}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent)] transition-all duration-300"
                style={{ width: `${selectedProj.overallProgress}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {(selectedProj.technologies || []).map((tech) => (
              <span key={tech} className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] text-xs text-[var(--text-secondary)]">
                {tech}
              </span>
            ))}
          </div>
        </div>

        {/* Levels */}
        <div className="mylog-card p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Project Levels & Tasks</h2>
            <form onSubmit={handleAddLevel} className="flex gap-2">
              <input
                type="text"
                value={newLevelName}
                onChange={(e) => setNewLevelName(e.target.value)}
                placeholder="New level name..."
                className="mylog-input sm:w-64"
              />
              <button type="submit" className="mylog-btn-primary text-xs shrink-0">
                + Add Level
              </button>
            </form>
          </div>

          <div className="space-y-4">
            {sortedLevels.map((level, idx) => (
              <div key={level._id} className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[var(--accent)]">#{idx + 1}</span>
                    <h3 className="font-semibold text-sm">{level.name}</h3>
                    <span className="text-xs text-[var(--text-secondary)]">({level.progressPercentage}%)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <select
                      value={level.status}
                      onChange={(e) => handleLevelStatusChange(level, e.target.value)}
                      className={`text-xs px-2 py-1 rounded-lg border bg-transparent cursor-pointer ${getStatusBadgeClass(level.status)}`}
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                    <button onClick={() => handleMoveLevel(idx, -1)} className="p-1.5 rounded-lg hover:bg-[var(--bg-card)] cursor-pointer" title="Move Up">
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleMoveLevel(idx, 1)} className="p-1.5 rounded-lg hover:bg-[var(--bg-card)] cursor-pointer" title="Move Down">
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleRenameLevel(level)} className="p-1.5 rounded-lg hover:text-[var(--accent)] cursor-pointer" title="Rename">
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleDeleteLevel(level._id)} className="p-1.5 rounded-lg hover:text-red-400 cursor-pointer" title="Delete Level">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Level Tasks */}
                <div className="space-y-1.5 pl-2">
                  {(level.tasks || []).map((t) => (
                    <div key={t._id} className="flex items-center justify-between gap-2 py-1 text-xs">
                      <button
                        onClick={() => handleToggleLevelTask(level._id, t)}
                        className="flex items-center gap-2 text-left cursor-pointer"
                      >
                        {t.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                        )}
                        <span className={t.completed ? 'line-through text-[var(--text-secondary)]' : ''}>
                          {t.title}
                        </span>
                      </button>
                      <button
                        onClick={() => handleDeleteLevelTask(level._id, t._id)}
                        className="text-[var(--text-secondary)] hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={taskInputs[level._id] || ''}
                      onChange={(e) => setTaskInputs((prev) => ({ ...prev, [level._id]: e.target.value }))}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddLevelTask(level._id))}
                      placeholder="Add task to this level..."
                      className="mylog-input text-xs py-1.5"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddLevelTask(level._id)}
                      className="mylog-btn-secondary text-xs py-1.5 px-3 shrink-0"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">My Projects</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Manage academic & personal projects with customizable levels and real progress tracking.
          </p>
        </div>
        <button onClick={openCreate} className="mylog-btn-primary flex items-center gap-2 self-start">
          <Plus className="w-4 h-4" /> New Project
        </button>
      </div>

      <div className="mylog-card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects..."
            className="mylog-input pl-9"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="mylog-input sm:w-48">
          <option value="All">All Statuses</option>
          <option value="Planning">Planning</option>
          <option value="In Progress">In Progress</option>
          <option value="On Hold">On Hold</option>
          <option value="Completed">Completed</option>
          <option value="Archived">Archived</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects yet"
          description="Create a project with customizable levels to track milestones and completion."
          actionLabel="Create Project"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p, idx) => {
            const compLevels = (p.levels || []).filter((l) => l.status === 'Completed').length;
            const totalLevels = p.levels?.length || 0;
            return (
              <div
                key={p._id}
                onClick={() => setSelectedProj(p)}
                className={`mylog-card mylog-card-interactive p-5 cursor-pointer flex flex-col justify-between gap-4 ${
                  idx % 3 === 0 ? 'mylog-card-sky' : idx % 3 === 1 ? 'mylog-card-lavender' : 'mylog-card-yellow'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs text-[var(--accent)] font-medium">{p.category} • {p.type}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${getStatusBadgeClass(p.status)}`}>
                      {p.status}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold truncate">{p.name}</h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">{p.description}</p>
                </div>

                <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-[var(--text-secondary)]">{compLevels}/{totalLevels} Levels</span>
                      <span className="font-semibold text-[var(--accent)]">{p.overallProgress}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-white border border-[#BAE6FD] overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-[#7DD3FC] to-[#C084FC]" style={{ width: `${p.overallProgress}%` }} />
                    </div>
                  </div>
                  <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                    <span>Due: {formatDate(p.expectedCompletionDate)}</span>
                    <span>{p.priority} Priority</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Project Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingProj ? 'Edit Project' : 'Create Project'}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSaveProject} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Project Name *</label>
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mylog-input" required />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Category</label>
              <input type="text" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Type</label>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="mylog-input">
                <option value="Individual">Individual</option>
                <option value="Team">Team</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="mylog-input">
                <option value="Planning">Planning</option>
                <option value="In Progress">In Progress</option>
                <option value="On Hold">On Hold</option>
                <option value="Completed">Completed</option>
                <option value="Archived">Archived</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Start Date</label>
              <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Expected Completion Date</label>
              <input type="date" value={form.expectedCompletionDate} onChange={(e) => setForm({ ...form, expectedCompletionDate: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">GitHub URL</label>
              <input type="text" value={form.githubUrl} onChange={(e) => setForm({ ...form, githubUrl: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Live Demo URL</label>
              <input type="text" value={form.liveDemoUrl} onChange={(e) => setForm({ ...form, liveDemoUrl: e.target.value })} className="mylog-input" />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Technologies (comma separated)</label>
            <input type="text" value={form.technologies} onChange={(e) => setForm({ ...form, technologies: e.target.value })} placeholder="React, Node.js, MongoDB" className="mylog-input" />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Description</label>
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mylog-input" />
          </div>

          {!editingProj && (
            <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={form.useDefaultLevels}
                onChange={(e) => setForm({ ...form, useDefaultLevels: e.target.checked })}
                className="accent-emerald-500"
              />
              Initialize with 7 default project levels (Idea & Planning → Documentation)
            </label>
          )}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="mylog-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="mylog-btn-primary">
              {saving ? 'Saving...' : editingProj ? 'Update Project' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Projects;
