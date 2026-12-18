export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const toInputDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
};

export const toInputDateTime = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const formatFileSize = (bytes) => {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
};

export const getStatusBadgeClass = (status) => {
  const s = String(status || '').toLowerCase();
  if (['completed', 'won', 'implemented', 'qualified', 'submitted', 'low'].includes(s)) {
    return 'bg-[#E0F2FE] text-[#0369A1] border-[#7DD3FC]';
  }
  if (['in progress', 'exploring', 'registered'].includes(s)) {
    return 'bg-[#F3E8FF] text-[#6B21A8] border-[#D8B4FE]';
  }
  if (['overdue', 'not selected', 'high', 'pending', 'planning', 'interested', 'upcoming', 'medium', 'new'].includes(s)) {
    return 'bg-[#FEF9C3] text-[#854D0E] border-[#FDE047]';
  }
  return 'bg-white text-slate-700 border-sky-200';
};
