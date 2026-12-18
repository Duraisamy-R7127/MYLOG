import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Shield, Sun, Moon, Bell, Download } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { usePinLock } from '../../context/PinLockContext';
import Modal from '../../components/Modal';

const Settings = () => {
  const { user, updateUserState, applyTheme } = useAuth();
  const { lockNow } = usePinLock();
  const navigate = useNavigate();

  // PIN Modals
  const [setupOpen, setSetupOpen] = useState(false);
  const [setupForm, setSetupForm] = useState({ pin: '', confirmPin: '', autoLockMinutes: user?.autoLockMinutes || 15 });
  const [changePinOpen, setChangePinOpen] = useState(false);
  const [changePinForm, setChangePinForm] = useState({ currentPin: '', newPin: '', confirmNewPin: '' });
  const [disablePinOpen, setDisablePinOpen] = useState(false);
  const [disablePinVal, setDisablePinVal] = useState('');

  const handleSetupPin = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/pin/setup', setupForm);
      updateUserState(data.data.user);
      sessionStorage.setItem('mylog_pin_unlocked', 'true');
      toast.success('PIN lock enabled!');
      setSetupOpen(false);
      setSetupForm({ pin: '', confirmPin: '', autoLockMinutes: data.data.user.autoLockMinutes });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to enable PIN.');
    }
  };

  const handleChangePin = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/pin/change', changePinForm);
      updateUserState(data.data.user);
      toast.success('PIN changed successfully.');
      setChangePinOpen(false);
      setChangePinForm({ currentPin: '', newPin: '', confirmNewPin: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change PIN.');
    }
  };

  const handleDisablePin = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/pin/disable', { pin: disablePinVal });
      updateUserState(data.data.user);
      toast.success('PIN lock disabled.');
      setDisablePinOpen(false);
      setDisablePinVal('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Incorrect PIN. Please try again.');
    }
  };

  const handleAutoLockChange = async (mins) => {
    try {
      const { data } = await api.put('/pin/settings', { autoLockMinutes: Number(mins) });
      updateUserState(data.data.user);
      toast.success('Auto-lock duration updated.');
    } catch {
      toast.error('Failed to update auto-lock duration.');
    }
  };

  const handleThemeChange = async (theme) => {
    applyTheme(theme);
    try {
      const { data } = await api.put('/auth/profile', { theme });
      updateUserState(data.data.user);
    } catch {
      toast.error('Failed to save theme preference.');
    }
  };

  const handleNotifPrefToggle = async (key) => {
    const current = user?.notificationPreferences?.[key] ?? true;
    try {
      const { data } = await api.put('/notifications/preferences', { [key]: !current });
      updateUserState(data.data.user);
      toast.success('Notification preferences updated.');
    } catch {
      toast.error('Failed to update notification preferences.');
    }
  };

  const handleEnableBrowserPush = async () => {
    if (!('Notification' in window)) {
      toast.error('Browser notifications are not supported.');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') {
      toast.info('Permission denied.');
      return;
    }
    toast.success('Browser notification permission granted.');

    if ('serviceWorker' in navigator && 'PushManager' in window) {
      try {
        const { data } = await api.get('/notifications/vapid-public-key');
        if (data.data.configured && data.data.publicKey) {
          const reg = await navigator.serviceWorker.register('/sw.js');
          const sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: data.data.publicKey,
          });
          await api.post('/notifications/push-subscribe', sub.toJSON());
          toast.success('Web Push enabled for closed-browser alerts.');
        }
      } catch {
        // Fallback to in-app + open-tab browser notifications
      }
    }
  };

  const handleExportData = async () => {
    try {
      const { data } = await api.get('/auth/export-data');
      const blob = new Blob([JSON.stringify(data.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mylog-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Personal data exported.');
    } catch {
      toast.error('Failed to export data.');
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Configure PIN security, appearance, notifications, and data export.
        </p>
      </div>

      {/* Security / PIN Lock */}
      <div className="mylog-card mylog-card-sky p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-[#0284C7]" />
            <div>
              <h2 className="text-base font-bold text-slate-800">Application PIN Lock</h2>
              <p className="text-xs text-slate-600">
                Protect your workspace with a 4-digit or 6-digit PIN and inactivity auto-lock.
              </p>
            </div>
          </div>
          <button
            onClick={() => (user?.pinEnabled ? setDisablePinOpen(true) : setSetupOpen(true))}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              user?.pinEnabled
                ? 'bg-[#FEF9C3] text-[#854D0E] border border-[#FDE047]'
                : 'mylog-btn-primary'
            }`}
          >
            {user?.pinEnabled ? 'Disable PIN Lock' : 'Enable PIN Lock'}
          </button>
        </div>

        {user?.pinEnabled && (
          <div className="pt-4 border-t border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Auto Lock Duration</label>
              <select
                value={user.autoLockMinutes || 15}
                onChange={(e) => handleAutoLockChange(e.target.value)}
                className="mylog-input"
              >
                <option value={1}>1 minute</option>
                <option value={5}>5 minutes</option>
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
            </div>
            <button onClick={() => setChangePinOpen(true)} className="mylog-btn-secondary text-xs">
              Change PIN
            </button>
            <button onClick={lockNow} className="mylog-btn-primary flex items-center justify-center gap-1.5 text-xs">
              <Lock className="w-3.5 h-3.5" /> Lock Now
            </button>
          </div>
        )}
      </div>

      {/* Pastel Theme Identity */}
      <div className="mylog-card mylog-card-lavender p-6 space-y-3">
        <h2 className="text-base font-bold text-slate-800">Pastel Dream Theme</h2>
        <p className="text-xs text-slate-600">
          MYLOG uses a permanent harmonious palette of Light Sky Blue, Light Lavender, Pure White, and Soft Light Yellow.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <span className="px-3 py-1.5 rounded-xl bg-[#E0F2FE] border border-[#7DD3FC] text-xs font-bold text-[#0369A1]">Light Sky Blue</span>
          <span className="px-3 py-1.5 rounded-xl bg-[#F3E8FF] border border-[#D8B4FE] text-xs font-bold text-[#6B21A8]">Light Lavender</span>
          <span className="px-3 py-1.5 rounded-xl bg-white border border-sky-200 text-xs font-bold text-slate-700">Pure White</span>
          <span className="px-3 py-1.5 rounded-xl bg-[#FEF9C3] border border-[#FDE047] text-xs font-bold text-[#854D0E]">Soft Light Yellow</span>
        </div>
      </div>

      {/* Notifications */}
      <div className="mylog-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-[var(--accent)]" />
            <h2 className="text-base font-semibold">Notification Preferences</h2>
          </div>
          <button onClick={handleEnableBrowserPush} className="mylog-btn-secondary text-xs">
            Browser Notification Permission
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { key: 'taskReminders', label: 'Task Reminders' },
            { key: 'taskDeadlines', label: 'Task Deadlines' },
            { key: 'overdueAlerts', label: 'Overdue Task Alerts' },
            { key: 'hackathonReminders', label: 'Hackathon & Round Reminders' },
            { key: 'projectDeadlines', label: 'Project Deadlines' },
            { key: 'browserPush', label: 'Browser Push Notifications' },
          ].map((item) => {
            const enabled = user?.notificationPreferences?.[item.key] ?? true;
            return (
              <label
                key={item.key}
                className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] cursor-pointer text-sm"
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={() => handleNotifPrefToggle(item.key)}
                  className="accent-emerald-500 w-4 h-4"
                />
              </label>
            );
          })}
        </div>
      </div>

      {/* Data Management */}
      <div className="mylog-card p-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Profile & Data Export</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Update your personal profile or export all your MyLog records as JSON.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button onClick={() => navigate('/profile')} className="mylog-btn-secondary text-xs">
            Edit Profile
          </button>
          <button onClick={handleExportData} className="mylog-btn-secondary flex items-center gap-2 text-xs">
            <Download className="w-4 h-4 text-[var(--accent)]" /> Export Personal Data (JSON)
          </button>
        </div>
      </div>

      {/* Setup PIN Modal */}
      <Modal isOpen={setupOpen} onClose={() => setSetupOpen(false)} title="Enable PIN Lock">
        <form onSubmit={handleSetupPin} className="space-y-4">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Enter 4 or 6-digit PIN</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={setupForm.pin}
              onChange={(e) => setSetupForm({ ...setupForm, pin: e.target.value.replace(/\D/g, '') })}
              className="mylog-input"
              required
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Confirm PIN</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={setupForm.confirmPin}
              onChange={(e) => setSetupForm({ ...setupForm, confirmPin: e.target.value.replace(/\D/g, '') })}
              className="mylog-input"
              required
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Auto Lock After (minutes)</label>
            <input
              type="number"
              min={1}
              max={120}
              value={setupForm.autoLockMinutes}
              onChange={(e) => setSetupForm({ ...setupForm, autoLockMinutes: Number(e.target.value) })}
              className="mylog-input"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSetupOpen(false)} className="mylog-btn-secondary">Cancel</button>
            <button type="submit" className="mylog-btn-primary">Enable PIN</button>
          </div>
        </form>
      </Modal>

      {/* Change PIN Modal */}
      <Modal isOpen={changePinOpen} onClose={() => setChangePinOpen(false)} title="Change PIN">
        <form onSubmit={handleChangePin} className="space-y-4">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Current PIN</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={changePinForm.currentPin}
              onChange={(e) => setChangePinForm({ ...changePinForm, currentPin: e.target.value.replace(/\D/g, '') })}
              className="mylog-input"
              required
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">New PIN (4 or 6 digits)</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={changePinForm.newPin}
              onChange={(e) => setChangePinForm({ ...changePinForm, newPin: e.target.value.replace(/\D/g, '') })}
              className="mylog-input"
              required
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Confirm New PIN</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={changePinForm.confirmNewPin}
              onChange={(e) => setChangePinForm({ ...changePinForm, confirmNewPin: e.target.value.replace(/\D/g, '') })}
              className="mylog-input"
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setChangePinOpen(false)} className="mylog-btn-secondary">Cancel</button>
            <button type="submit" className="mylog-btn-primary">Update PIN</button>
          </div>
        </form>
      </Modal>

      {/* Disable PIN Modal */}
      <Modal isOpen={disablePinOpen} onClose={() => setDisablePinOpen(false)} title="Disable PIN Lock">
        <form onSubmit={handleDisablePin} className="space-y-4">
          <p className="text-xs text-[var(--text-secondary)]">
            Verify your current PIN to disable PIN protection.
          </p>
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={disablePinVal}
            onChange={(e) => setDisablePinVal(e.target.value.replace(/\D/g, ''))}
            placeholder="Enter current PIN"
            className="mylog-input"
            required
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDisablePinOpen(false)} className="mylog-btn-secondary">Cancel</button>
            <button type="submit" className="mylog-btn-primary">Disable PIN</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Settings;
