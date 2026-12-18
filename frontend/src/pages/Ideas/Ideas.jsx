import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Lightbulb, Plus, Search, Star, Edit2, Trash2, ExternalLink } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../../services/api';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate, getStatusBadgeClass } from '../../utils/formatters';

const EMPTY_IDEA = {
  title: '',
  description: '',
  category: 'General',
  relatedProject: '',
  referenceLinks: '',
  priority: 'Medium',
  tags: '',
  status: 'New',
  isFavorite: false,
};

const Ideas = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [ideas, setIdeas] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [favOnly, setFavOnly] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingIdea, setEditingIdea] = useState(null);
  const [form, setForm] = useState(EMPTY_IDEA);
  const [saving, setSaving] = useState(false);
  const [detailIdea, setDetailIdea] = useState(null);

  const fetchIdeas = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter !== 'All') params.status = statusFilter;
      if (favOnly) params.favorite = 'true';
      if (search.trim()) params.search = search.trim();
      const [ideasRes, projRes] = await Promise.all([
        api.get('/ideas', { params }),
        api.get('/projects'),
      ]);
      setIdeas(ideasRes.data.data.ideas || []);
      setProjects(projRes.data.data.projects || []);
    } catch {
      toast.error('Failed to load ideas.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, favOnly, search]);

  useEffect(() => {
    fetchIdeas();
  }, [fetchIdeas]);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      openCreate();
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const openCreate = () => {
    setEditingIdea(null);
    setForm(EMPTY_IDEA);
    setFormOpen(true);
  };

  const openEdit = (idea) => {
    setEditingIdea(idea);
    setForm({
      title: idea.title || '',
      description: idea.description || '',
      category: idea.category || 'General',
      relatedProject: idea.relatedProject?._id || '',
      referenceLinks: (idea.referenceLinks || []).join(', '),
      priority: idea.priority || 'Medium',
      tags: (idea.tags || []).join(', '),
      status: idea.status || 'New',
      isFavorite: Boolean(idea.isFavorite),
    });
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      if (editingIdea) {
        await api.put(`/ideas/${editingIdea._id}`, form);
        toast.success('Idea updated.');
      } else {
        await api.post('/ideas', form);
        toast.success('Idea saved.');
      }
      setFormOpen(false);
      fetchIdeas();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save idea.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFav = async (e, id) => {
    e.stopPropagation();
    try {
      await api.patch(`/ideas/${id}/favorite`);
      fetchIdeas();
    } catch {
      toast.error('Failed to update favorite.');
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm('Delete this idea?')) return;
    try {
      await api.delete(`/ideas/${id}`);
      toast.success('Idea deleted.');
      fetchIdeas();
    } catch {
      toast.error('Failed to delete idea.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">My Ideas</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Capture brainstorms, hackathon concepts, and link them to your projects.
          </p>
        </div>
        <button onClick={openCreate} className="mylog-btn-primary flex items-center gap-2 self-start">
          <Plus className="w-4 h-4" /> Save Idea
        </button>
      </div>

      <div className="mylog-card p-4 flex flex-col sm:flex-row gap-3 items-center">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ideas, tags..."
            className="mylog-input pl-9"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="mylog-input sm:w-44">
          <option value="All">All Statuses</option>
          <option value="New">New</option>
          <option value="Exploring">Exploring</option>
          <option value="In Progress">In Progress</option>
          <option value="Implemented">Implemented</option>
          <option value="Archived">Archived</option>
        </select>
        <button
          onClick={() => setFavOnly((f) => !f)}
          className={`px-3.5 py-2 rounded-xl text-xs font-medium border flex items-center gap-1.5 cursor-pointer shrink-0 ${
            favOnly
              ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
              : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
          }`}
        >
          <Star className="w-3.5 h-3.5" /> Favourites
        </button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : ideas.length === 0 ? (
        <EmptyState
          icon={Lightbulb}
          title="No ideas saved yet"
          description="Save your next big idea, research topic, or hackathon pitch here."
          actionLabel="Save Idea"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ideas.map((idea, idx) => (
            <div
              key={idea._id}
              onClick={() => setDetailIdea(idea)}
              className={`mylog-card mylog-card-interactive p-5 cursor-pointer flex flex-col justify-between gap-4 ${
                idx % 3 === 0 ? 'mylog-card-yellow' : idx % 3 === 1 ? 'mylog-card-lavender' : 'mylog-card-sky'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${getStatusBadgeClass(idea.status)}`}>
                    {idea.status}
                  </span>
                  <button
                    onClick={(e) => handleToggleFav(e, idea._id)}
                    className={`p-1 rounded-lg cursor-pointer ${
                      idea.isFavorite ? 'text-amber-400' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    <Star className="w-4 h-4" fill={idea.isFavorite ? 'currentColor' : 'none'} />
                  </button>
                </div>
                <h3 className="text-base font-semibold truncate">{idea.title}</h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">{idea.description}</p>
                {idea.relatedProject && (
                  <p className="text-[11px] text-[var(--accent)] mt-2">
                    Project: {idea.relatedProject.name}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)] text-xs">
                <span className="text-[var(--text-secondary)]">{formatDate(idea.createdDate)}</span>
                <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                  <button onClick={() => openEdit(idea)} className="p-1.5 rounded-lg hover:text-[var(--accent)] cursor-pointer">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={(e) => handleDelete(e, idea._id)} className="p-1.5 rounded-lg hover:text-red-400 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingIdea ? 'Edit Idea' : 'Save New Idea'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Idea Title *</label>
            <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mylog-input" required />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Detailed Description</label>
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mylog-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Category</label>
              <input type="text" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="mylog-input">
                <option value="New">New</option>
                <option value="Exploring">Exploring</option>
                <option value="In Progress">In Progress</option>
                <option value="Implemented">Implemented</option>
                <option value="Archived">Archived</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Priority</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="mylog-input">
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Related Project</label>
              <select value={form.relatedProject} onChange={(e) => setForm({ ...form, relatedProject: e.target.value })} className="mylog-input">
                <option value="">None</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>{p.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Tags (comma separated)</label>
            <input type="text" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} className="mylog-input" />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Reference Links (comma separated)</label>
            <input type="text" value={form.referenceLinks} onChange={(e) => setForm({ ...form, referenceLinks: e.target.value })} className="mylog-input" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="mylog-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="mylog-btn-primary">
              {saving ? 'Saving...' : 'Save Idea'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        isOpen={Boolean(detailIdea)}
        onClose={() => setDetailIdea(null)}
        title={detailIdea?.title || 'Idea Details'}
      >
        {detailIdea && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <span className={`px-2.5 py-0.5 rounded-full text-xs border ${getStatusBadgeClass(detailIdea.status)}`}>
                {detailIdea.status}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs border ${getStatusBadgeClass(detailIdea.priority)}`}>
                {detailIdea.priority} Priority
              </span>
            </div>
            <p className="whitespace-pre-wrap text-[var(--text-secondary)]">{detailIdea.description || 'No description.'}</p>
            {detailIdea.referenceLinks?.length > 0 && (
              <div>
                <div className="text-xs text-[var(--text-secondary)] mb-1">Reference Links</div>
                <div className="space-y-1">
                  {detailIdea.referenceLinks.map((l, i) => (
                    <a key={i} href={l} target="_blank" rel="noreferrer" className="text-xs text-[var(--accent)] hover:underline flex items-center gap-1">
                      {l} <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Ideas;
