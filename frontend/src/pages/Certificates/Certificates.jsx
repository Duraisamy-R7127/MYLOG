import React, { useEffect, useState, useCallback } from 'react';
import { Award, Plus, Search, Download, Eye, Edit2, Trash2, ExternalLink } from 'lucide-react';
import { toast } from 'react-toastify';
import api, { buildAuthedFileUrl, downloadAuthedFile } from '../../services/api';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate, toInputDate } from '../../utils/formatters';

const EMPTY_CERT = {
  name: '',
  issuingOrganization: '',
  category: 'Course',
  issueDate: '',
  expiryDate: '',
  certificateId: '',
  credentialUrl: '',
  description: '',
};

const Certificates = () => {
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('newest');

  const [formOpen, setFormOpen] = useState(false);
  const [editingCert, setEditingCert] = useState(null);
  const [form, setForm] = useState(EMPTY_CERT);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [previewCert, setPreviewCert] = useState(null);

  const fetchCerts = useCallback(async () => {
    setLoading(true);
    try {
      const params = { sort };
      if (category !== 'All') params.category = category;
      if (search.trim()) params.search = search.trim();
      const { data } = await api.get('/certificates', { params });
      setCerts(data.data.certificates || []);
    } catch {
      toast.error('Failed to load certificates.');
    } finally {
      setLoading(false);
    }
  }, [category, search, sort]);

  useEffect(() => {
    fetchCerts();
  }, [fetchCerts]);

  const openCreate = () => {
    setEditingCert(null);
    setForm(EMPTY_CERT);
    setFile(null);
    setFormOpen(true);
  };

  const openEdit = (c) => {
    setEditingCert(c);
    setForm({
      name: c.name || '',
      issuingOrganization: c.issuingOrganization || '',
      category: c.category || 'Course',
      issueDate: toInputDate(c.issueDate),
      expiryDate: toInputDate(c.expiryDate),
      certificateId: c.certificateId || '',
      credentialUrl: c.credentialUrl || '',
      description: c.description || '',
    });
    setFile(null);
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.issuingOrganization.trim() || !form.issueDate) {
      toast.error('Certificate name, organization, and issue date are required.');
      return;
    }

    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (file) fd.append('file', file);

    setSaving(true);
    try {
      if (editingCert) {
        await api.put(`/certificates/${editingCert._id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Certificate updated.');
      } else {
        await api.post('/certificates', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Certificate added.');
      }
      setFormOpen(false);
      fetchCerts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save certificate.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this certificate?')) return;
    try {
      await api.delete(`/certificates/${id}`);
      toast.success('Certificate deleted.');
      fetchCerts();
    } catch {
      toast.error('Failed to delete certificate.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">My Certificates</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Store course completions, hackathon awards, and verified credentials.
          </p>
        </div>
        <button onClick={openCreate} className="mylog-btn-primary flex items-center gap-2 self-start">
          <Plus className="w-4 h-4" /> Add Certificate
        </button>
      </div>

      <div className="mylog-card p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search certificates..."
            className="mylog-input pl-9"
          />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="mylog-input">
          <option value="All">All Categories</option>
          <option value="Course">Course</option>
          <option value="Hackathon">Hackathon</option>
          <option value="Internship">Internship</option>
          <option value="Workshop">Workshop</option>
          <option value="Competition">Competition</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="mylog-input">
          <option value="newest">Sort: Newest Issue Date</option>
          <option value="oldest">Sort: Oldest Issue Date</option>
          <option value="name">Sort: Name (A–Z)</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : certs.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No certificates stored"
          description="Add your earned certificates with PDF or image proofs."
          actionLabel="Add Certificate"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {certs.map((c, idx) => (
            <div
              key={c._id}
              className={`mylog-card mylog-card-interactive p-5 flex flex-col justify-between gap-4 ${
                idx % 3 === 0 ? 'mylog-card-lavender' : idx % 3 === 1 ? 'mylog-card-yellow' : 'mylog-card-sky'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-medium">
                    {c.category}
                  </span>
                  <span className="text-xs text-[var(--text-secondary)]">{formatDate(c.issueDate)}</span>
                </div>
                <h3 className="font-semibold text-base truncate">{c.name}</h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">{c.issuingOrganization}</p>
                {c.certificateId && (
                  <p className="text-[11px] text-[var(--text-secondary)] mt-2">ID: {c.certificateId}</p>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)]">
                <div>
                  {c.credentialUrl && (
                    <a
                      href={c.credentialUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-[var(--accent)] hover:underline flex items-center gap-1"
                    >
                      Verify <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  {(c.file?.blobId || c.file?.storagePath) && (
                    <>
                      <button
                        onClick={() => setPreviewCert(c)}
                        className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        title="Preview"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() =>
                          downloadAuthedFile(`/certificates/${c._id}/download`, c.file?.originalName || c.name).catch(
                            (err) => toast.error(err.response?.data?.message || 'Failed to download certificate.')
                          )
                        }
                        className="p-2 rounded-lg text-[var(--accent)] cursor-pointer"
                        title="Download"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    </>
                  )}
                  <button onClick={() => openEdit(c)} className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(c._id)} className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-red-400 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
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
        title={editingCert ? 'Edit Certificate' : 'Add Certificate'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Certificate Name *</label>
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mylog-input" required />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Issuing Organization *</label>
              <input type="text" value={form.issuingOrganization} onChange={(e) => setForm({ ...form, issuingOrganization: e.target.value })} className="mylog-input" required />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mylog-input">
                <option value="Course">Course</option>
                <option value="Hackathon">Hackathon</option>
                <option value="Internship">Internship</option>
                <option value="Workshop">Workshop</option>
                <option value="Competition">Competition</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Issue Date *</label>
              <input type="date" value={form.issueDate} onChange={(e) => setForm({ ...form, issueDate: e.target.value })} className="mylog-input" required />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Expiry Date (Optional)</label>
              <input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Certificate ID</label>
              <input type="text" value={form.certificateId} onChange={(e) => setForm({ ...form, certificateId: e.target.value })} className="mylog-input" />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Credential URL</label>
            <input type="text" value={form.credentialUrl} onChange={(e) => setForm({ ...form, credentialUrl: e.target.value })} className="mylog-input" />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Certificate File (PDF, PNG, JPG)</label>
            <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(e) => setFile(e.target.files?.[0] || null)} className="mylog-input" />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Description</label>
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mylog-input" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="mylog-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="mylog-btn-primary">
              {saving ? 'Saving...' : 'Save Certificate'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Preview Modal */}
      <Modal
        isOpen={Boolean(previewCert)}
        onClose={() => setPreviewCert(null)}
        title={previewCert?.name || 'Certificate Preview'}
        maxWidth="max-w-4xl"
      >
        {previewCert && (
          <div className="h-[70vh] w-full">
            {previewCert.file?.mimeType?.startsWith('image/') ? (
              <img
                src={buildAuthedFileUrl(`/certificates/${previewCert._id}/preview`)}
                alt={previewCert.name}
                className="max-h-full mx-auto rounded-xl object-contain"
              />
            ) : (
              <iframe
                src={buildAuthedFileUrl(`/certificates/${previewCert._id}/preview`)}
                title={previewCert.name}
                className="w-full h-full rounded-xl border border-[var(--border-subtle)]"
              />
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Certificates;
