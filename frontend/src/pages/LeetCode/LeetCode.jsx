import React, { useEffect, useState, useCallback } from 'react';
import {
  Code2,
  Plus,
  Search,
  Eye,
  Edit2,
  Trash2,
  ExternalLink,
  BarChart3,
  Calendar as CalendarIcon,
  ListChecks,
  Clock,
  Cpu,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../../services/api';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate, toInputDate } from '../../utils/formatters';

const TOPICS = [
  'Array',
  'String',
  'Linked List',
  'Tree',
  'Graph',
  'Dynamic Programming',
  'Sorting',
  'Searching',
  'Stack',
  'Queue',
  'Hash Table',
  'Recursion',
  'Other',
];

const LANGUAGES = ['Python', 'Java', 'C', 'C++', 'JavaScript', 'Other'];

const EMPTY_FORM = {
  problemNumber: '',
  problemName: '',
  problemSlug: '',
  difficulty: 'Easy',
  topic: 'Array',
  language: 'Python',
  solvedDate: new Date().toISOString().slice(0, 10),
  problemUrl: '',
  notes: '',
  timeComplexity: '',
  spaceComplexity: '',
};

const toSlug = (text) =>
  String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

const getDifficultyBadge = (diff) => {
  if (diff === 'Easy') return 'bg-[#E0F2FE] text-[#0369A1] border-[#7DD3FC]';
  if (diff === 'Medium') return 'bg-[#F3E8FF] text-[#6B21A8] border-[#D8B4FE]';
  return 'bg-[#FEF9C3] text-[#854D0E] border-[#FDE047]';
};

const LeetCode = () => {
  const [problems, setProblems] = useState([]);
  const [statsData, setStatsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('problems');

  // Filters
  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [topicFilter, setTopicFilter] = useState('All');
  const [languageFilter, setLanguageFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [sortBy, setSortBy] = useState('date_desc');

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingProblem, setEditingProblem] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [detailProblem, setDetailProblem] = useState(null);

  // Calendar state
  const [calMonth, setCalMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedCalDate, setSelectedCalDate] = useState('');
  const [selectedDayProblems, setSelectedDayProblems] = useState([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { sort: sortBy };
      if (search.trim()) params.search = search.trim();
      if (difficultyFilter !== 'All') params.difficulty = difficultyFilter;
      if (topicFilter !== 'All') params.topic = topicFilter;
      if (languageFilter !== 'All') params.language = languageFilter;
      if (dateFilter) params.solvedDate = dateFilter;

      const [listRes, statsRes] = await Promise.all([
        api.get('/leetcode', { params }),
        api.get('/leetcode/stats'),
      ]);
      setProblems(listRes.data.data.problems || []);
      setStatsData(statsRes.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load LeetCode records.');
    } finally {
      setLoading(false);
    }
  }, [search, difficultyFilter, topicFilter, languageFilter, dateFilter, sortBy]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openCreate = () => {
    setEditingProblem(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (p) => {
    setEditingProblem(p);
    setForm({
      problemNumber: String(p.problemNumber),
      problemName: p.problemName || '',
      problemSlug: '',
      difficulty: p.difficulty || 'Easy',
      topic: p.topic || 'Array',
      language: p.language || 'Python',
      solvedDate: toInputDate(p.solvedDate),
      problemUrl: p.problemUrl || '',
      notes: p.notes || '',
      timeComplexity: p.timeComplexity || '',
      spaceComplexity: p.spaceComplexity || '',
    });
    setFormOpen(true);
  };

  const handleSlugChange = (slugVal) => {
    const clean = toSlug(slugVal);
    setForm((prev) => ({
      ...prev,
      problemSlug: slugVal,
      problemUrl: clean ? `https://leetcode.com/problems/${clean}/` : prev.problemUrl,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.problemNumber || !form.problemName.trim()) {
      toast.error('Problem number and problem name are required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        problemNumber: Number(form.problemNumber),
        problemName: form.problemName.trim(),
        difficulty: form.difficulty,
        topic: form.topic,
        language: form.language,
        solvedDate: form.solvedDate,
        problemUrl: form.problemUrl.trim(),
        notes: form.notes,
        timeComplexity: form.timeComplexity.trim(),
        spaceComplexity: form.spaceComplexity.trim(),
      };

      if (editingProblem) {
        await api.put(`/leetcode/${editingProblem._id}`, payload);
        toast.success('LeetCode problem updated.');
      } else {
        await api.post('/leetcode', payload);
        toast.success(`Added #${payload.problemNumber} ${payload.problemName}!`);
      }
      setFormOpen(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save problem.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this LeetCode problem from your log?')) return;
    try {
      await api.delete(`/leetcode/${id}`);
      toast.success('Problem deleted.');
      if (detailProblem?._id === id) setDetailProblem(null);
      fetchData();
    } catch {
      toast.error('Failed to delete problem.');
    }
  };

  const handleCalendarDayClick = async (dateStr) => {
    setSelectedCalDate(dateStr);
    try {
      const { data } = await api.get('/leetcode', { params: { solvedDate: dateStr } });
      setSelectedDayProblems(data.data.problems || []);
    } catch {
      setSelectedDayProblems([]);
    }
  };

  const stats = statsData?.stats || { totalSolved: 0, easyCount: 0, mediumCount: 0, hardCount: 0 };
  const topicStats = statsData?.topicStats || [];
  const weeklyActivity = statsData?.weeklyActivity || [];
  const monthlyActivity = statsData?.monthlyActivity || [];
  const calendarMap = statsData?.calendarMap || {};
  const recentSolved = statsData?.recentSolved || [];

  const maxWeekly = Math.max(1, ...weeklyActivity.map((d) => d.count));
  const maxMonthly = Math.max(1, ...monthlyActivity.map((m) => m.count));

  // Build calendar cells for calMonth
  const year = calMonth.getFullYear();
  const month = calMonth.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const calCells = [];
  for (let i = 0; i < firstDayOfWeek; i++) calCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const dateObj = new Date(year, month, d);
    const pad = (n) => String(n).padStart(2, '0');
    const dateStr = `${year}-${pad(month + 1)}-${pad(d)}`;
    calCells.push({ day: d, dateStr, count: calendarMap[dateStr] || 0, dateObj });
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mylog-card mylog-card-sky p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-[#BAE6FD] text-[11px] font-bold text-[#0284C7] mb-2">
            <Code2 className="w-3.5 h-3.5" />
            <span>LEETCODE TRACKER</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-800">
            My LeetCode Journey
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Track your coding practice, celebrate your progress and improve consistently.
          </p>
        </div>
        <button onClick={openCreate} className="mylog-btn-primary flex items-center gap-2 self-start shrink-0">
          <Plus className="w-4 h-4" /> Add Problem
        </button>
      </div>

      {/* 4 Summary Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="mylog-card mylog-card-interactive mylog-card-sky p-5">
          <div className="text-xs font-semibold text-slate-600 mb-2">Total Problems Solved</div>
          <div className="text-3xl font-extrabold font-display text-[#0284C7]">{stats.totalSolved}</div>
        </div>
        <div className="mylog-card mylog-card-interactive bg-white border-[#BAE6FD] p-5">
          <div className="text-xs font-semibold text-slate-600 mb-2">Easy Problems</div>
          <div className="text-3xl font-extrabold font-display text-[#0369A1]">{stats.easyCount}</div>
        </div>
        <div className="mylog-card mylog-card-interactive mylog-card-lavender p-5">
          <div className="text-xs font-semibold text-slate-600 mb-2">Medium Problems</div>
          <div className="text-3xl font-extrabold font-display text-[#7E22CE]">{stats.mediumCount}</div>
        </div>
        <div className="mylog-card mylog-card-interactive mylog-card-yellow p-5">
          <div className="text-xs font-semibold text-slate-600 mb-2">Hard Problems</div>
          <div className="text-3xl font-extrabold font-display text-[#A16207]">{stats.hardCount}</div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'problems', label: 'My Solved Problems', icon: ListChecks },
          { id: 'analytics', label: 'Progress Analytics', icon: BarChart3 },
          { id: 'calendar', label: 'Activity Calendar', icon: CalendarIcon },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition ${
                activeTab === tab.id
                  ? 'bg-gradient-to-r from-[#BAE6FD] via-[#E9D5FF] to-[#FEF08A] text-slate-800 border border-[#7DD3FC] shadow-sm'
                  : 'bg-white/90 text-slate-600 border border-[#BAE6FD]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SOLVED PROBLEMS */}
      {activeTab === 'problems' && (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="mylog-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by #number or problem name..."
                className="mylog-input pl-9"
              />
            </div>
            <select value={difficultyFilter} onChange={(e) => setDifficultyFilter(e.target.value)} className="mylog-input">
              <option value="All">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
            <select value={topicFilter} onChange={(e) => setTopicFilter(e.target.value)} className="mylog-input">
              <option value="All">All Topics</option>
              {TOPICS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <select value={languageFilter} onChange={(e) => setLanguageFilter(e.target.value)} className="mylog-input">
              <option value="All">All Languages</option>
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="mylog-input"
                title="Filter by solved date"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-6 flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="text-xs text-slate-500">
                Showing <strong className="text-slate-800">{problems.length}</strong> solved problem(s)
              </div>
              <div className="flex items-center gap-2">
                {dateFilter && (
                  <button onClick={() => setDateFilter('')} className="text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer">
                    Clear date
                  </button>
                )}
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="mylog-input w-48 py-1.5 text-xs">
                  <option value="date_desc">Sort: Latest Solved</option>
                  <option value="date_asc">Sort: Oldest Solved</option>
                  <option value="number_asc">Sort: Problem # (Low → High)</option>
                  <option value="number_desc">Sort: Problem # (High → Low)</option>
                  <option value="difficulty">Sort: Difficulty</option>
                </select>
              </div>
            </div>
          </div>

          {loading ? (
            <LoadingSpinner />
          ) : problems.length === 0 ? (
            <EmptyState
              icon={Code2}
              title="No LeetCode problems logged yet"
              description="Add your first solved LeetCode problem to start tracking your consistency, topics, and progress."
              actionLabel="Add First Problem"
              onAction={openCreate}
            />
          ) : (
            <div className="mylog-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#BAE6FD] bg-gradient-to-r from-[#F0F9FF] via-[#FAF5FF] to-[#FEFCE8] text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                      <th className="py-3.5 px-4">#</th>
                      <th className="py-3.5 px-4">Problem Name</th>
                      <th className="py-3.5 px-4">Difficulty</th>
                      <th className="py-3.5 px-4">Topic</th>
                      <th className="py-3.5 px-4">Language</th>
                      <th className="py-3.5 px-4">Solved Date</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sky-100 text-sm">
                    {problems.map((p) => (
                      <tr key={p._id} className="hover:bg-[#F0F9FF]/60 transition">
                        <td className="py-3.5 px-4 font-extrabold text-[#0284C7]">#{p.problemNumber}</td>
                        <td className="py-3.5 px-4 font-bold text-slate-800">
                          <div className="flex items-center gap-2">
                            <span>{p.problemName}</span>
                            {p.problemUrl && (
                              <a
                                href={p.problemUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[#7E22CE] hover:text-[#0284C7]"
                                title="Open on LeetCode"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getDifficultyBadge(p.difficulty)}`}>
                            {p.difficulty}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-0.5 rounded-lg bg-white border border-[#BAE6FD] text-xs font-medium text-slate-700">
                            {p.topic}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold text-slate-600">{p.language}</td>
                        <td className="py-3.5 px-4 text-xs text-slate-600">{formatDate(p.solvedDate)}</td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => setDetailProblem(p)}
                              className="p-2 rounded-lg text-slate-500 hover:text-[#0284C7] hover:bg-[#E0F2FE] cursor-pointer"
                              title="View Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => openEdit(p)}
                              className="p-2 rounded-lg text-slate-500 hover:text-[#7E22CE] hover:bg-[#F3E8FF] cursor-pointer"
                              title="Edit"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(p._id)}
                              className="p-2 rounded-lg text-slate-500 hover:text-[#854D0E] hover:bg-[#FEF9C3] cursor-pointer"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PROGRESS ANALYTICS */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Difficulty Distribution */}
            <div className="mylog-card mylog-card-sky p-6 space-y-4">
              <h2 className="text-base font-extrabold font-display text-slate-800">
                Difficulty Distribution
              </h2>
              {[
                { label: 'Easy', count: stats.easyCount, bar: 'bg-[#7DD3FC]' },
                { label: 'Medium', count: stats.mediumCount, bar: 'bg-[#C084FC]' },
                { label: 'Hard', count: stats.hardCount, bar: 'bg-[#FDE047]' },
              ].map((d) => {
                const pct = stats.totalSolved > 0 ? Math.round((d.count / stats.totalSolved) * 100) : 0;
                return (
                  <div key={d.label} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold text-slate-700">
                      <span>{d.label}</span>
                      <span>
                        {d.count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-white border border-[#BAE6FD] overflow-hidden">
                      <div className={`h-full ${d.bar} rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Topic-wise Statistics */}
            <div className="mylog-card mylog-card-lavender p-6 space-y-3">
              <h2 className="text-base font-extrabold font-display text-slate-800">
                Topic-Wise Statistics
              </h2>
              {topicStats.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">No topic data yet.</p>
              ) : (
                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {topicStats.map((t) => {
                    const pct = stats.totalSolved > 0 ? Math.round((t.count / stats.totalSolved) * 100) : 0;
                    return (
                      <div key={t.topic} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold text-slate-700">
                          <span>{t.topic}</span>
                          <span>{t.count} solved</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-white border border-[#D8B4FE] overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-[#7DD3FC] to-[#C084FC] rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Weekly Activity */}
            <div className="mylog-card bg-white/95 border-[#BAE6FD] p-6">
              <h2 className="text-base font-extrabold font-display text-slate-800 mb-4">
                Weekly Activity (Last 7 Days)
              </h2>
              <div className="grid grid-cols-7 gap-2 items-end h-36">
                {weeklyActivity.map((d) => {
                  const h = Math.round((d.count / maxWeekly) * 100);
                  return (
                    <div key={d.date} className="flex flex-col items-center h-full justify-end gap-1.5">
                      <span className="text-[10px] font-bold text-[#0284C7]">{d.count > 0 ? d.count : ''}</span>
                      <div className="w-full max-w-[28px] h-24 bg-[#F0F9FF] rounded-lg border border-[#BAE6FD] flex items-end overflow-hidden">
                        <div
                          className="w-full bg-gradient-to-t from-[#7DD3FC] to-[#C084FC] rounded-t-md transition-all"
                          style={{ height: `${h}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-semibold text-slate-600">{d.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Monthly Activity */}
            <div className="mylog-card mylog-card-yellow p-6">
              <h2 className="text-base font-extrabold font-display text-slate-800 mb-4">
                Monthly Activity (6 Months)
              </h2>
              <div className="grid grid-cols-6 gap-2 items-end h-36">
                {monthlyActivity.map((m) => {
                  const h = Math.round((m.count / maxMonthly) * 100);
                  return (
                    <div key={m.month} className="flex flex-col items-center h-full justify-end gap-1.5">
                      <span className="text-[10px] font-bold text-[#854D0E]">{m.count > 0 ? m.count : ''}</span>
                      <div className="w-full max-w-[28px] h-24 bg-white rounded-lg border border-[#FDE047] flex items-end overflow-hidden">
                        <div
                          className="w-full bg-gradient-to-t from-[#FDE047] to-[#E9D5FF] rounded-t-md transition-all"
                          style={{ height: `${h}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-semibold text-slate-600">{m.month}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recent Solved */}
            <div className="mylog-card mylog-card-sky p-6">
              <h2 className="text-base font-extrabold font-display text-slate-800 mb-4">
                Recent Solved Problems
              </h2>
              {recentSolved.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">No problems solved yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {recentSolved.map((r) => (
                    <div
                      key={r._id}
                      onClick={() => setDetailProblem(r)}
                      className="p-3 rounded-xl bg-white/90 border border-[#BAE6FD] flex items-center justify-between gap-2 cursor-pointer hover:border-[#C084FC] transition"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-800 truncate">
                          #{r.problemNumber} {r.problemName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {r.topic} • {formatDate(r.solvedDate)}
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${getDifficultyBadge(r.difficulty)}`}>
                        {r.difficulty}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ACTIVITY CALENDAR */}
      {activeTab === 'calendar' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 mylog-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold font-display text-slate-800">
                {calMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </h2>
              <div className="flex gap-2">
                <button
                  onClick={() => setCalMonth(new Date(year, month - 1, 1))}
                  className="p-2 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] hover:border-[#C084FC] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setCalMonth(new Date(year, month + 1, 1))}
                  className="p-2 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] hover:border-[#C084FC] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-bold text-slate-500">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-1">{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {calCells.map((cell, idx) =>
                !cell ? (
                  <div key={`empty-${idx}`} className="h-14 rounded-xl" />
                ) : (
                  <button
                    key={cell.dateStr}
                    onClick={() => handleCalendarDayClick(cell.dateStr)}
                    className={`h-14 rounded-xl border p-1.5 flex flex-col items-center justify-between transition cursor-pointer ${
                      selectedCalDate === cell.dateStr
                        ? 'border-[#7E22CE] bg-[#F3E8FF] shadow-sm'
                        : cell.count > 0
                        ? 'border-[#7DD3FC] bg-gradient-to-br from-[#E0F2FE] to-[#FEF9C3]/70 hover:border-[#C084FC]'
                        : 'border-sky-100 bg-white hover:bg-[#F0F9FF]'
                    }`}
                  >
                    <span className="text-xs font-bold text-slate-700">{cell.day}</span>
                    {cell.count > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-[#FEF08A] text-[#854D0E] border border-[#FDE047] text-[10px] font-extrabold">
                        {cell.count}
                      </span>
                    )}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="mylog-card mylog-card-lavender p-6 space-y-4">
            <h2 className="text-base font-extrabold font-display text-slate-800">
              {selectedCalDate ? `Solved on ${formatDate(selectedCalDate)}` : 'Select a Date'}
            </h2>
            {!selectedCalDate ? (
              <p className="text-xs text-slate-600">
                Click any highlighted date on the calendar to inspect the problems solved on that day.
              </p>
            ) : selectedDayProblems.length === 0 ? (
              <p className="text-xs text-slate-600">No problems solved on this date.</p>
            ) : (
              <div className="space-y-2.5">
                {selectedDayProblems.map((p) => (
                  <div
                    key={p._id}
                    onClick={() => setDetailProblem(p)}
                    className="p-3 rounded-xl bg-white/95 border border-[#D8B4FE] cursor-pointer hover:border-[#7DD3FC] transition"
                  >
                    <div className="text-xs font-bold text-slate-800">
                      #{p.problemNumber} {p.problemName}
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-[11px] text-slate-500">{p.topic} • {p.language}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getDifficultyBadge(p.difficulty)}`}>
                        {p.difficulty}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add / Edit Problem Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingProblem ? `Edit Problem #${editingProblem.problemNumber}` : 'Add LeetCode Problem'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Problem Number *</label>
              <input
                type="number"
                min={1}
                value={form.problemNumber}
                onChange={(e) => setForm({ ...form, problemNumber: e.target.value })}
                placeholder="e.g., 1"
                className="mylog-input"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Problem Name *</label>
              <input
                type="text"
                value={form.problemName}
                onChange={(e) => setForm({ ...form, problemName: e.target.value })}
                placeholder="e.g., Two Sum"
                className="mylog-input"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Difficulty</label>
              <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })} className="mylog-input">
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Topic</label>
              <select value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} className="mylog-input">
                {TOPICS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Language</label>
              <select value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })} className="mylog-input">
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Date Solved</label>
              <input
                type="date"
                value={form.solvedDate}
                onChange={(e) => setForm({ ...form, solvedDate: e.target.value })}
                className="mylog-input"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[#7E22CE]" /> Problem Slug (optional, builds URL)
              </label>
              <input
                type="text"
                value={form.problemSlug}
                onChange={(e) => handleSlugChange(e.target.value)}
                placeholder="e.g., two-sum"
                className="mylog-input"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Problem URL</label>
            <input
              type="text"
              value={form.problemUrl}
              onChange={(e) => setForm({ ...form, problemUrl: e.target.value })}
              placeholder="https://leetcode.com/problems/two-sum/"
              className="mylog-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Time Complexity (optional)</label>
              <input
                type="text"
                value={form.timeComplexity}
                onChange={(e) => setForm({ ...form, timeComplexity: e.target.value })}
                placeholder="e.g., O(n)"
                className="mylog-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Space Complexity (optional)</label>
              <input
                type="text"
                value={form.spaceComplexity}
                onChange={(e) => setForm({ ...form, spaceComplexity: e.target.value })}
                placeholder="e.g., O(n)"
                className="mylog-input"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Personal Notes</label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Key intuition, edge cases, or mistakes to remember..."
              className="mylog-input"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setFormOpen(false)} className="mylog-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="mylog-btn-primary disabled:opacity-60">
              {saving ? 'Saving...' : editingProblem ? 'Update Problem' : 'Save Problem'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Details Modal */}
      <Modal
        isOpen={Boolean(detailProblem)}
        onClose={() => setDetailProblem(null)}
        title={detailProblem ? `#${detailProblem.problemNumber} — ${detailProblem.problemName}` : 'Problem Details'}
      >
        {detailProblem && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-3 py-0.5 rounded-full text-xs font-bold border ${getDifficultyBadge(detailProblem.difficulty)}`}>
                {detailProblem.difficulty}
              </span>
              <span className="px-3 py-0.5 rounded-full text-xs font-semibold bg-[#E0F2FE] text-[#0369A1] border border-[#7DD3FC]">
                {detailProblem.topic}
              </span>
              <span className="px-3 py-0.5 rounded-full text-xs font-semibold bg-[#F3E8FF] text-[#6B21A8] border border-[#D8B4FE]">
                {detailProblem.language}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD]">
                <div className="text-[11px] text-slate-500">Solved Date</div>
                <div className="font-bold text-slate-800 mt-0.5">{formatDate(detailProblem.solvedDate)}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF5FF] border border-[#E9D5FF]">
                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Time Complexity
                </div>
                <div className="font-bold text-slate-800 mt-0.5">{detailProblem.timeComplexity || '—'}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#FEFCE8] border border-[#FDE047]">
                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Cpu className="w-3 h-3" /> Space Complexity
                </div>
                <div className="font-bold text-slate-800 mt-0.5">{detailProblem.spaceComplexity || '—'}</div>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-500 mb-1">Personal Notes</div>
              <p className="p-3.5 rounded-xl bg-[#F0F9FF]/60 border border-[#BAE6FD] whitespace-pre-wrap text-slate-700">
                {detailProblem.notes || 'No personal notes added.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              {detailProblem.problemUrl ? (
                <a
                  href={detailProblem.problemUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mylog-btn-primary inline-flex items-center gap-2 text-xs"
                >
                  <span>Open on LeetCode</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span className="text-xs text-slate-400">No LeetCode URL provided.</span>
              )}
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    const p = detailProblem;
                    setDetailProblem(null);
                    openEdit(p);
                  }}
                  className="mylog-btn-secondary text-xs"
                >
                  Edit
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default LeetCode;
