import React, { useEffect, useState, useCallback } from 'react';
import { FileUser, Upload, Download, Eye, Trash2, Star, RefreshCw, ExternalLink } from 'lucide-react';
import { toast } from 'react-toastify';
import api, { buildAuthedFileUrl, downloadAuthedFile } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate, formatFileSize } from '../../utils/formatters';

const Resume = () => {
  const { user, updateUserState } = useAuth();
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editingResume, setEditingResume] = useState(null);
  const [form, setForm] = useState({ title: '', version: 'v1.0', description: '', isPrimary: false });
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [previewResume, setPreviewResume] = useState(null);

  const [links, setLinks] = useState({
    linkedinUrl: user?.linkedinUrl || '',
    linkedinUrl2: user?.linkedinUrl2 || '',
    githubUrl: user?.githubUrl || '',
    githubUrl2: user?.githubUrl2 || '',
    portfolioUrl: user?.portfolioUrl || '',
    portfolioUrl2: user?.portfolioUrl2 || '',
  });
  const [savingLinks, setSavingLinks] = useState(false);

  useEffect(() => {
    if (!user) return;
    setLinks({
      linkedinUrl: user.linkedinUrl || '',
      linkedinUrl2: user.linkedinUrl2 || '',
      githubUrl: user.githubUrl || '',
      githubUrl2: user.githubUrl2 || '',
      portfolioUrl: user.portfolioUrl || '',
      portfolioUrl2: user.portfolioUrl2 || '',
    });
  }, [user]);

  const fetchResumes = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/resumes');
      setResumes(data.data.resumes || []);
    } catch {
      toast.error('Failed to load resumes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchResumes();
  }, [fetchResumes]);

  const openCreate = () => {
    setEditingResume(null);
    setForm({ title: '', version: `v${resumes.length + 1}.0`, description: '', isPrimary: resumes.length === 0 });
    setFile(null);
    setUploadOpen(true);
  };

  const openReplace = (r) => {
    setEditingResume(r);
    setForm({ title: r.title, version: r.version, description: r.description || '', isPrimary: r.isPrimary });
    setFile(null);
    setUploadOpen(true);
  };

  const handleSaveResume = async (e) => {
    e.preventDefault();
    if (!editingResume && !file) {
      toast.error('Please select a resume file (PDF, DOC, or DOCX).');
      return;
    }

    const fd = new FormData();
    fd.append('title', form.title);
    fd.append('version', form.version);
    fd.append('description', form.description);
    fd.append('isPrimary', String(form.isPrimary));
    if (file) fd.append('file', file);

    setSaving(true);
    try {
      if (editingResume) {
        await api.put(`/resumes/${editingResume._id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Resume updated.');
      } else {
        await api.post('/resumes', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Resume uploaded.');
      }
      setUploadOpen(false);
      fetchResumes();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save resume.');
    } finally {
      setSaving(false);
    }
  };

  const handleSetPrimary = async (id) => {
    try {
      await api.patch(`/resumes/${id}/primary`);
      toast.success('Primary resume updated.');
      fetchResumes();
    } catch {
      toast.error('Failed to set primary resume.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this resume version?')) return;
    try {
      await api.delete(`/resumes/${id}`);
      toast.success('Resume deleted.');
      fetchResumes();
    } catch {
      toast.error('Failed to delete resume.');
    }
  };

  const handleSaveLinks = async (e) => {
    e.preventDefault();
    setSavingLinks(true);
    try {
      const { data } = await api.put('/auth/profile', links);
      updateUserState(data.data.user);
      toast.success('Career & portfolio links saved.');
    } catch {
      toast.error('Failed to update links.');
    } finally {
      setSavingLinks(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">My Resume</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Store multiple resume versions, mark your primary resume, and manage portfolio links.
          </p>
        </div>
        <button onClick={openCreate} className="mylog-btn-primary flex items-center gap-2 self-start">
          <Upload className="w-4 h-4" /> Upload Resume
        </button>
      </div>

      {/* Optional Profile Links */}
      <form onSubmit={handleSaveLinks} className="mylog-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Career & Portfolio Links</h2>
          <button type="submit" disabled={savingLinks} className="mylog-btn-secondary text-xs py-1.5 px-3 disabled:opacity-60">
            {savingLinks ? 'Saving...' : 'Save Links'}
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="space-y-2">
            <label className="block text-[11px] text-[var(--text-secondary)]">LinkedIn URLs</label>
            <div className="flex gap-1">
              <input
                type="text"
                value={links.linkedinUrl}
                onChange={(e) => setLinks({ ...links, linkedinUrl: e.target.value })}
                placeholder="https://linkedin.com/in/... (1)"
                className="mylog-input"
              />
              {links.linkedinUrl && (
                <a
                  href={/^https?:\/\//i.test(links.linkedinUrl) ? links.linkedinUrl : `https://${links.linkedinUrl}`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent)] shrink-0"
                  title="Open LinkedIn 1"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
            <div className="flex gap-1">
              <input
                type="text"
                value={links.linkedinUrl2}
                onChange={(e) => setLinks({ ...links, linkedinUrl2: e.target.value })}
                placeholder="https://linkedin.com/in/... (2)"
                className="mylog-input"
              />
              {links.linkedinUrl2 && (
                <a
                  href={/^https?:\/\//i.test(links.linkedinUrl2) ? links.linkedinUrl2 : `https://${links.linkedinUrl2}`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent)] shrink-0"
                  title="Open LinkedIn 2"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
          <div className="space-y-2">
            <label className="block text-[11px] text-[var(--text-secondary)]">GitHub URLs</label>
            <div className="flex gap-1">
              <input
                type="text"
                value={links.githubUrl}
                onChange={(e) => setLinks({ ...links, githubUrl: e.target.value })}
                placeholder="https://github.com/... (1)"
                className="mylog-input"
              />
              {links.githubUrl && (
                <a
                  href={/^https?:\/\//i.test(links.githubUrl) ? links.githubUrl : `https://${links.githubUrl}`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent)] shrink-0"
                  title="Open GitHub 1"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
            <div className="flex gap-1">
              <input
                type="text"
                value={links.githubUrl2}
                onChange={(e) => setLinks({ ...links, githubUrl2: e.target.value })}
                placeholder="https://github.com/... (2)"
                className="mylog-input"
              />
              {links.githubUrl2 && (
                <a
                  href={/^https?:\/\//i.test(links.githubUrl2) ? links.githubUrl2 : `https://${links.githubUrl2}`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent)] shrink-0"
                  title="Open GitHub 2"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
          <div className="space-y-2">
            <label className="block text-[11px] text-[var(--text-secondary)]">Portfolio URLs</label>
            <div className="flex gap-1">
              <input
                type="text"
                value={links.portfolioUrl}
                onChange={(e) => setLinks({ ...links, portfolioUrl: e.target.value })}
                placeholder="https://yourportfolio.com (1)"
                className="mylog-input"
              />
              {links.portfolioUrl && (
                <a
                  href={/^https?:\/\//i.test(links.portfolioUrl) ? links.portfolioUrl : `https://${links.portfolioUrl}`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent)] shrink-0"
                  title="Open Portfolio 1"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
            <div className="flex gap-1">
              <input
                type="text"
                value={links.portfolioUrl2}
                onChange={(e) => setLinks({ ...links, portfolioUrl2: e.target.value })}
                placeholder="https://yourportfolio.com (2)"
                className="mylog-input"
              />
              {links.portfolioUrl2 && (
                <a
                  href={/^https?:\/\//i.test(links.portfolioUrl2) ? links.portfolioUrl2 : `https://${links.portfolioUrl2}`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent)] shrink-0"
                  title="Open Portfolio 2"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      </form>

      {loading ? (
        <LoadingSpinner />
      ) : resumes.length === 0 ? (
        <EmptyState
          icon={FileUser}
          title="No resumes uploaded"
          description="Upload your PDF, DOC, or DOCX resume and track multiple versions."
          actionLabel="Upload Resume"
          onAction={openCreate}
        />
      ) : (
        <div className="space-y-3">
          {resumes.map((r) => (
            <div
              key={r._id}
              className={`mylog-card mylog-card-interactive p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                r.isPrimary ? 'mylog-card-yellow border-[#FDE047]' : 'mylog-card-sky'
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-base">{r.title}</h3>
                  <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] text-xs font-mono">
                    {r.version}
                  </span>
                  {r.isPrimary && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-semibold flex items-center gap-1">
                      <Star className="w-3 h-3" fill="currentColor" /> Primary
                    </span>
                  )}
                </div>
                {r.description && <p className="text-xs text-[var(--text-secondary)]">{r.description}</p>}
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {r.file?.originalName} • {formatFileSize(r.file?.fileSize)} • Updated {formatDate(r.lastUpdatedDate)}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!r.isPrimary && (
                  <button
                    onClick={() => handleSetPrimary(r._id)}
                    className="mylog-btn-secondary text-xs py-1.5 px-3"
                  >
                    Set Primary
                  </button>
                )}
                {r.file?.mimeType === 'application/pdf' && (
                  <button
                    onClick={() => setPreviewResume(r)}
                    className="p-2 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    title="Preview PDF"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() =>
                    downloadAuthedFile(`/resumes/${r._id}/download`, r.file?.originalName || r.title).catch((err) =>
                      toast.error(err.response?.data?.message || 'Failed to download resume.')
                    )
                  }
                  className="p-2 rounded-lg bg-[var(--bg-elevated)] text-[var(--accent)] cursor-pointer"
                  title="Download"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  onClick={() => openReplace(r)}
                  className="p-2 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer"
                  title="Replace / Update"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(r._id)}
                  className="p-2 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-red-400 cursor-pointer"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload / Replace Modal */}
      <Modal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title={editingResume ? 'Update / Replace Resume' : 'Upload Resume'}
      >
        <form onSubmit={handleSaveResume} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Resume Title *</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Software Engineer Resume"
                className="mylog-input"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Version *</label>
              <input
                type="text"
                value={form.version}
                onChange={(e) => setForm({ ...form, version: e.target.value })}
                placeholder="v1.0"
                className="mylog-input"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              Resume File (PDF, DOC, DOCX) {editingResume ? '(optional to replace)' : '*'}
            </label>
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="mylog-input"
              required={!editingResume}
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mylog-input"
            />
          </div>
          {!editingResume && (
            <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={form.isPrimary}
                onChange={(e) => setForm({ ...form, isPrimary: e.target.checked })}
                className="accent-emerald-500"
              />
              Mark as Primary Resume
            </label>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setUploadOpen(false)} className="mylog-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="mylog-btn-primary">
              {saving ? 'Saving...' : 'Save Resume'}
            </button>
          </div>
        </form>
      </Modal>

      {/* PDF Preview Modal */}
      <Modal
        isOpen={Boolean(previewResume)}
        onClose={() => setPreviewResume(null)}
        title={`${previewResume?.title} (${previewResume?.version})`}
        maxWidth="max-w-4xl"
      >
        {previewResume && (
          <div className="h-[75vh] w-full">
            <iframe
              src={buildAuthedFileUrl(`/resumes/${previewResume._id}/preview`)}
              title={previewResume.title}
              className="w-full h-full rounded-xl border border-[var(--border-subtle)]"
            />
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Resume;
