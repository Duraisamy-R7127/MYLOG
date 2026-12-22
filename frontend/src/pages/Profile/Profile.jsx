import React, { useState, useEffect } from 'react';
import { Camera, Save, User, ExternalLink } from 'lucide-react';
import { toast } from 'react-toastify';
import api, { buildAuthedFileUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const Profile = () => {
  const { user, updateUserState } = useAuth();
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    phoneNumber: user?.phoneNumber || '',
    collegeName: user?.collegeName || '',
    department: user?.department || '',
    yearOfStudy: user?.yearOfStudy || '',
    bio: user?.bio || '',
    linkedinUrl: user?.linkedinUrl || '',
    linkedinUrl2: user?.linkedinUrl2 || '',
    githubUrl: user?.githubUrl || '',
    githubUrl2: user?.githubUrl2 || '',
    portfolioUrl: user?.portfolioUrl || '',
    portfolioUrl2: user?.portfolioUrl2 || '',
  });
  const [saving, setSaving] = useState(false);
  const [picTimestamp, setPicTimestamp] = useState(Date.now());

  useEffect(() => {
    if (!user) return;
    setForm({
      fullName: user.fullName || '',
      phoneNumber: user.phoneNumber || '',
      collegeName: user.collegeName || '',
      department: user.department || '',
      yearOfStudy: user.yearOfStudy || '',
      bio: user.bio || '',
      linkedinUrl: user.linkedinUrl || '',
      linkedinUrl2: user.linkedinUrl2 || '',
      githubUrl: user.githubUrl || '',
      githubUrl2: user.githubUrl2 || '',
      portfolioUrl: user.portfolioUrl || '',
      portfolioUrl2: user.portfolioUrl2 || '',
    });
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      toast.error('Full name is required.');
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.put('/auth/profile', form);
      updateUserState(data.data.user);
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handlePictureUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('picture', file);
    try {
      const { data } = await api.post('/auth/profile/picture', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateUserState(data.data.user);
      setPicTimestamp(Date.now());
      toast.success('Profile picture updated.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload picture.');
    }
    e.target.value = '';
  };

  const hasAvatar = Boolean(user?.profilePicture?.blobId || user?.profilePicture?.storagePath);
  const avatarUrl = hasAvatar ? `${buildAuthedFileUrl('/auth/profile/picture')}&t=${picTimestamp}` : null;

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Profile</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Manage your personal, academic, and social profile details.
        </p>
      </div>

      {/* Avatar Card */}
      <div className="mylog-card p-6 flex flex-col sm:flex-row items-center gap-6">
        <div className="relative">
          {avatarUrl ? (
            <img src={avatarUrl} alt={user?.fullName} className="w-24 h-24 rounded-2xl object-cover border border-[var(--border-subtle)]" />
          ) : (
            <div className="w-24 h-24 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
              <User className="w-10 h-10" />
            </div>
          )}
          <label
            className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-[var(--accent)] text-[#04130d] flex items-center justify-center cursor-pointer shadow-lg hover:scale-105 transition"
            title="Upload profile picture"
          >
            <Camera className="w-4 h-4" />
            <input type="file" accept=".png,.jpg,.jpeg,.webp" className="hidden" onChange={handlePictureUpload} />
          </label>
        </div>
        <div className="text-center sm:text-left">
          <h2 className="text-xl font-bold">{user?.fullName}</h2>
          <p className="text-sm text-[var(--text-secondary)]">Personal Productivity Workspace</p>
          {user?.collegeName && (
            <p className="text-xs text-[var(--accent)] mt-1">
              {user.collegeName} {user.department ? `• ${user.department}` : ''}
            </p>
          )}
        </div>
      </div>

      {/* Profile Form */}
      <form onSubmit={handleSave} className="mylog-card p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Full Name *</label>
            <input type="text" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="mylog-input" required />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Phone Number (Optional)</label>
            <input type="text" value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} className="mylog-input" />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">College Name</label>
            <input type="text" value={form.collegeName} onChange={(e) => setForm({ ...form, collegeName: e.target.value })} className="mylog-input" />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Department</label>
            <input type="text" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="mylog-input" />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Year of Study</label>
            <input type="text" value={form.yearOfStudy} onChange={(e) => setForm({ ...form, yearOfStudy: e.target.value })} placeholder="e.g., 3rd Year B.Tech" className="mylog-input" />
          </div>
          <div className="space-y-2">
            <label className="block text-xs text-[var(--text-secondary)]">LinkedIn URLs</label>
            <div className="flex gap-1.5">
              <input type="text" value={form.linkedinUrl} onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })} placeholder="https://linkedin.com/in/... (1)" className="mylog-input" />
              {form.linkedinUrl && (
                <a
                  href={/^https?:\/\//i.test(form.linkedinUrl) ? form.linkedinUrl : `https://${form.linkedinUrl}`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent)] shrink-0"
                  title="Open LinkedIn 1"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
            <div className="flex gap-1.5">
              <input type="text" value={form.linkedinUrl2} onChange={(e) => setForm({ ...form, linkedinUrl2: e.target.value })} placeholder="https://linkedin.com/in/... (2)" className="mylog-input" />
              {form.linkedinUrl2 && (
                <a
                  href={/^https?:\/\//i.test(form.linkedinUrl2) ? form.linkedinUrl2 : `https://${form.linkedinUrl2}`}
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
            <label className="block text-xs text-[var(--text-secondary)]">GitHub URLs</label>
            <div className="flex gap-1.5">
              <input type="text" value={form.githubUrl} onChange={(e) => setForm({ ...form, githubUrl: e.target.value })} placeholder="https://github.com/... (1)" className="mylog-input" />
              {form.githubUrl && (
                <a
                  href={/^https?:\/\//i.test(form.githubUrl) ? form.githubUrl : `https://${form.githubUrl}`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent)] shrink-0"
                  title="Open GitHub 1"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
            <div className="flex gap-1.5">
              <input type="text" value={form.githubUrl2} onChange={(e) => setForm({ ...form, githubUrl2: e.target.value })} placeholder="https://github.com/... (2)" className="mylog-input" />
              {form.githubUrl2 && (
                <a
                  href={/^https?:\/\//i.test(form.githubUrl2) ? form.githubUrl2 : `https://${form.githubUrl2}`}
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
          <div className="sm:col-span-2 space-y-2">
            <label className="block text-xs text-[var(--text-secondary)]">Portfolio URLs</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex gap-1.5">
                <input type="text" value={form.portfolioUrl} onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })} placeholder="https://yourportfolio.com (1)" className="mylog-input" />
                {form.portfolioUrl && (
                  <a
                    href={/^https?:\/\//i.test(form.portfolioUrl) ? form.portfolioUrl : `https://${form.portfolioUrl}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent)] shrink-0"
                    title="Open Portfolio 1"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
              <div className="flex gap-1.5">
                <input type="text" value={form.portfolioUrl2} onChange={(e) => setForm({ ...form, portfolioUrl2: e.target.value })} placeholder="https://yourportfolio.com (2)" className="mylog-input" />
                {form.portfolioUrl2 && (
                  <a
                    href={/^https?:\/\//i.test(form.portfolioUrl2) ? form.portfolioUrl2 : `https://${form.portfolioUrl2}`}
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
          <div className="sm:col-span-2">
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Bio</label>
            <textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className="mylog-input" />
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="mylog-btn-primary flex items-center gap-2">
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Profile'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default Profile;
