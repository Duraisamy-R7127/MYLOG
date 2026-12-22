import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FileText, Upload, Search, Download, Eye, Edit2, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import api, { buildAuthedFileUrl, downloadAuthedFile } from '../../services/api';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate, formatFileSize } from '../../utils/formatters';

const Files = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('newest');

  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [metaForm, setMetaForm] = useState({ fileName: '', description: '', category: 'Academic', tags: '' });

  const [editItem, setEditItem] = useState(null);
  const [previewItem, setPreviewItem] = useState(null);

  const fetchFiles = useCallback(async () => {
    setLoading(true);
    try {
      const params = { sort };
      if (category !== 'All') params.category = category;
      if (search.trim()) params.search = search.trim();
      const { data } = await api.get('/files', { params });
      setFiles(data.data.files || []);
    } catch {
      toast.error('Failed to load files.');
    } finally {
      setLoading(false);
    }
  }, [category, search, sort]);

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setUploadOpen(true);
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error('Please choose a file.');
      return;
    }

    const fd = new FormData();
    fd.append('file', selectedFile);
    fd.append('fileName', metaForm.fileName || selectedFile.name);
    fd.append('description', metaForm.description);
    fd.append('category', metaForm.category);
    fd.append('tags', metaForm.tags);

    setUploading(true);
    setUploadProgress(0);
    try {
      await api.post('/files', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total) setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
        },
      });
      toast.success('File uploaded securely.');
      setUploadOpen(false);
      setSelectedFile(null);
      setMetaForm({ fileName: '', description: '', category: 'Academic', tags: '' });
      fetchFiles();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleUpdateMeta = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/files/${editItem._id}`, {
        fileName: editItem.fileName,
        description: editItem.description,
        category: editItem.category,
        tags: editItem.tagsText,
      });
      toast.success('File details updated.');
      setEditItem(null);
      fetchFiles();
    } catch {
      toast.error('Failed to update file.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Permanently delete this file?')) return;
    try {
      await api.delete(`/files/${id}`);
      toast.success('File deleted.');
      fetchFiles();
    } catch {
      toast.error('Failed to delete file.');
    }
  };

  const canPreview = (mime) =>
    mime === 'application/pdf' || (mime && mime.startsWith('image/'));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Important Files</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Securely store PDFs, presentations, spreadsheets, documents, images, and ZIP archives.
          </p>
        </div>
        <button onClick={() => setUploadOpen(true)} className="mylog-btn-primary flex items-center gap-2 self-start">
          <Upload className="w-4 h-4" /> Upload File
        </button>
      </div>

      <div className="mylog-card p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search files, tags..."
            className="mylog-input pl-9"
          />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="mylog-input">
          <option value="All">All Categories</option>
          <option value="Academic">Academic</option>
          <option value="Personal">Personal</option>
          <option value="Hackathon">Hackathon</option>
          <option value="Project">Project</option>
          <option value="General">General</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="mylog-input">
          <option value="newest">Sort: Newest First</option>
          <option value="oldest">Sort: Oldest First</option>
          <option value="size">Sort: Largest Size</option>
          <option value="name">Sort: Name (A–Z)</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : files.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No files uploaded"
          description="Upload PDF, PPTX, DOCX, XLSX, images, or ZIP files to keep them organized."
          actionLabel="Upload File"
          onAction={() => setUploadOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {files.map((f, idx) => (
            <div
              key={f._id}
              className={`mylog-card mylog-card-interactive p-5 flex flex-col justify-between gap-4 ${
                idx % 3 === 0 ? 'mylog-card-sky' : idx % 3 === 1 ? 'mylog-card-lavender' : 'mylog-card-yellow'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="px-2 py-0.5 rounded-md bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-bold">
                    {f.fileType}
                  </span>
                  <span className="text-xs text-[var(--text-secondary)]">{formatFileSize(f.fileSize)}</span>
                </div>
                <h3 className="font-semibold text-sm truncate" title={f.fileName}>{f.fileName}</h3>
                {f.description && (
                  <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">{f.description}</p>
                )}
                <div className="text-[11px] text-[var(--text-secondary)] mt-2">
                  {f.category} • {formatDate(f.uploadDate)}
                </div>
              </div>

              <div className="flex items-center justify-end gap-1 pt-3 border-t border-[var(--border-subtle)]">
                {canPreview(f.mimeType) && (
                  <button
                    onClick={() => setPreviewItem(f)}
                    className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                    title="Preview"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() =>
                    downloadAuthedFile(`/files/${f._id}/download`, f.originalName || f.fileName).catch((err) =>
                      toast.error(err.response?.data?.message || 'Failed to download file.')
                    )
                  }
                  className="p-2 rounded-lg text-[var(--accent)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                  title="Download"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setEditItem({ ...f, tagsText: (f.tags || []).join(', ') })}
                  className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                  title="Rename / Edit"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(f._id)}
                  className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-red-400 hover:bg-[var(--bg-elevated)] cursor-pointer"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      <Modal isOpen={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload Important File">
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              Select File (PDF, PPT, PPTX, DOC, DOCX, XLS, XLSX, JPG, PNG, ZIP) *
            </label>
            <input
              type="file"
              accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.zip"
              onChange={(e) => {
                const file = e.target.files?.[0];
                setSelectedFile(file || null);
                if (file && !metaForm.fileName) {
                  setMetaForm((m) => ({ ...m, fileName: file.name }));
                }
              }}
              className="mylog-input"
              required
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Display Name</label>
            <input
              type="text"
              value={metaForm.fileName}
              onChange={(e) => setMetaForm({ ...metaForm, fileName: e.target.value })}
              className="mylog-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Category</label>
              <select
                value={metaForm.category}
                onChange={(e) => setMetaForm({ ...metaForm, category: e.target.value })}
                className="mylog-input"
              >
                <option value="Academic">Academic</option>
                <option value="Personal">Personal</option>
                <option value="Hackathon">Hackathon</option>
                <option value="Project">Project</option>
                <option value="General">General</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Tags (comma separated)</label>
              <input
                type="text"
                value={metaForm.tags}
                onChange={(e) => setMetaForm({ ...metaForm, tags: e.target.value })}
                className="mylog-input"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Description</label>
            <textarea
              rows={2}
              value={metaForm.description}
              onChange={(e) => setMetaForm({ ...metaForm, description: e.target.value })}
              className="mylog-input"
            />
          </div>
          {uploading && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span>Uploading...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                <div className="h-full bg-[var(--accent)] transition-all" style={{ width: `${uploadProgress}%` }} />
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setUploadOpen(false)} className="mylog-btn-secondary">Cancel</button>
            <button type="submit" disabled={uploading} className="mylog-btn-primary">
              {uploading ? 'Uploading...' : 'Upload'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Metadata Modal */}
      <Modal isOpen={Boolean(editItem)} onClose={() => setEditItem(null)} title="Edit File Details">
        {editItem && (
          <form onSubmit={handleUpdateMeta} className="space-y-4">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">File Name</label>
              <input
                type="text"
                value={editItem.fileName}
                onChange={(e) => setEditItem({ ...editItem, fileName: e.target.value })}
                className="mylog-input"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Category</label>
              <input
                type="text"
                value={editItem.category}
                onChange={(e) => setEditItem({ ...editItem, category: e.target.value })}
                className="mylog-input"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Description</label>
              <textarea
                rows={2}
                value={editItem.description}
                onChange={(e) => setEditItem({ ...editItem, description: e.target.value })}
                className="mylog-input"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditItem(null)} className="mylog-btn-secondary">Cancel</button>
              <button type="submit" className="mylog-btn-primary">Save Changes</button>
            </div>
          </form>
        )}
      </Modal>

      {/* Preview Modal */}
      <Modal
        isOpen={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.fileName || 'Preview'}
        maxWidth="max-w-4xl"
      >
        {previewItem && (
          <div className="h-[70vh] w-full">
            {previewItem.mimeType?.startsWith('image/') ? (
              <img
                src={buildAuthedFileUrl(`/files/${previewItem._id}/preview`)}
                alt={previewItem.fileName}
                className="max-h-full mx-auto rounded-xl object-contain"
              />
            ) : (
              <iframe
                src={buildAuthedFileUrl(`/files/${previewItem._id}/preview`)}
                title={previewItem.fileName}
                className="w-full h-full rounded-xl border border-[var(--border-subtle)]"
              />
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Files;
