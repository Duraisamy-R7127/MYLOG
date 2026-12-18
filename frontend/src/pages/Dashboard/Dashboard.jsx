import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  ListTodo,
  Trophy,
  FolderKanban,
  Award,
  Lightbulb,
  Plus,
  Upload,
  CalendarClock,
  Activity,
  TrendingUp,
  ArrowUpRight,
} from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate, getStatusBadgeClass } from '../../utils/formatters';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [todaysSchedule, setTodaysSchedule] = useState([]);
  const [weeklyActivity, setWeeklyActivity] = useState([]);
  const [deadlines, setDeadlines] = useState([]);
  const [activities, setActivities] = useState([]);
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [statsRes, deadlinesRes, actRes, projRes] = await Promise.all([
          api.get('/dashboard/stats'),
          api.get('/dashboard/upcoming-deadlines'),
          api.get('/dashboard/recent-activities'),
          api.get('/projects'),
        ]);
        setStats(statsRes.data.data.stats);
        setTodaysSchedule(statsRes.data.data.todaysSchedule || []);
        setWeeklyActivity(statsRes.data.data.weeklyActivity || []);
        setDeadlines(deadlinesRes.data.data.deadlines || []);
        setActivities(actRes.data.data.activities || []);
        setProjects((projRes.data.data.projects || []).slice(0, 4));
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  const getGreeting = () => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 17) return 'Good afternoon';
    return 'Good evening';
  };

  if (loading) return <LoadingSpinner variant="cards" />;

  const summaryCards = [
    { label: 'Total Tasks', value: stats?.totalTasks ?? 0, icon: ListTodo, card: 'mylog-card-sky', iconBg: 'bg-white text-[#0284C7] border-[#7DD3FC]' },
    { label: 'Completed Tasks', value: stats?.completedTasks ?? 0, icon: CheckCircle2, card: 'mylog-card-lavender', iconBg: 'bg-white text-[#7E22CE] border-[#D8B4FE]' },
    { label: 'Pending Tasks', value: stats?.pendingTasks ?? 0, icon: Clock, card: 'mylog-card-yellow', iconBg: 'bg-white text-[#A16207] border-[#FDE047]' },
    { label: 'Overdue Tasks', value: stats?.overdueTasks ?? 0, icon: AlertTriangle, card: 'bg-white border border-[#BAE6FD]', iconBg: 'bg-[#FEF9C3] text-[#854D0E] border-[#FDE047]' },
    { label: 'Active Hackathons', value: stats?.activeHackathons ?? 0, icon: Trophy, card: 'mylog-card-lavender', iconBg: 'bg-white text-[#7E22CE] border-[#D8B4FE]' },
    { label: 'Ongoing Projects', value: stats?.ongoingProjects ?? 0, icon: FolderKanban, card: 'mylog-card-sky', iconBg: 'bg-white text-[#0284C7] border-[#7DD3FC]' },
    { label: 'Total Certificates', value: stats?.totalCertificates ?? 0, icon: Award, card: 'bg-white border border-[#E9D5FF]', iconBg: 'bg-[#E0F2FE] text-[#0284C7] border-[#BAE6FD]' },
    { label: 'Total Saved Ideas', value: stats?.totalIdeas ?? 0, icon: Lightbulb, card: 'mylog-card-yellow', iconBg: 'bg-white text-[#A16207] border-[#FDE047]' },
  ];

  const maxWeekly = Math.max(1, ...weeklyActivity.map((d) => d.total));
  const pct = stats?.productivityPercentage ?? 0;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div
        className="mylog-card p-6 sm:p-7 relative overflow-hidden border-[#BAE6FD]"
        style={{
          background:
            'linear-gradient(125deg, rgba(255,255,255,0.96) 0%, rgba(224,242,254,0.88) 42%, rgba(243,232,255,0.86) 76%, rgba(254,249,195,0.85) 100%)',
        }}
      >
        <div className="relative flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/90 border border-[#D8B4FE] text-[#7E22CE] text-[11px] font-bold uppercase tracking-wider mb-2.5 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-[#FDE047]" />
              {getGreeting()} •{' '}
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
              })}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-800 tracking-tight">
              Welcome back, {user?.fullName}
            </h1>
            <p className="text-sm text-slate-600 mt-1 font-medium">
              Your bright, organized hub for tasks, hackathons, projects, and secure storage.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button onClick={() => navigate('/tasks?action=new')} className="mylog-btn-primary flex items-center gap-1.5 text-xs">
              <Plus className="w-4 h-4" /> Add New Task
            </button>
            <button onClick={() => navigate('/hackathons?action=new')} className="mylog-btn-secondary flex items-center gap-1.5 text-xs">
              <Trophy className="w-3.5 h-3.5 text-[#7E22CE]" /> Add Hackathon
            </button>
            <button onClick={() => navigate('/projects?action=new')} className="mylog-btn-secondary flex items-center gap-1.5 text-xs">
              <FolderKanban className="w-3.5 h-3.5 text-[#0284C7]" /> Add Project
            </button>
            <button onClick={() => navigate('/ideas?action=new')} className="mylog-btn-secondary flex items-center gap-1.5 text-xs">
              <Lightbulb className="w-3.5 h-3.5 text-[#A16207]" /> Save Idea
            </button>
            <button onClick={() => navigate('/files?action=new')} className="mylog-btn-secondary flex items-center gap-1.5 text-xs">
              <Upload className="w-3.5 h-3.5 text-[#0284C7]" /> Upload File
            </button>
          </div>
        </div>
      </div>

      {/* 8 Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className={`mylog-card mylog-card-interactive p-4 sm:p-5 ${card.card}`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-600">{card.label}</span>
                <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shadow-sm ${card.iconBg}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold font-display text-slate-800">
                {card.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Today's Schedule + Productivity Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="mylog-card mylog-card-sky p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-extrabold font-display text-slate-800 flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-white border border-[#7DD3FC] flex items-center justify-center shadow-sm">
                <Clock className="w-4 h-4 text-[#0284C7]" />
              </div>
              Today&apos;s Schedule
            </h2>
            <button
              onClick={() => navigate('/tasks')}
              className="text-xs font-bold text-[#0284C7] hover:underline flex items-center gap-1 cursor-pointer"
            >
              View all <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {todaysSchedule.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
              <p className="text-sm text-slate-600">No tasks scheduled for today.</p>
              <button
                onClick={() => navigate('/tasks?action=new')}
                className="mt-3 text-xs font-bold text-[#7E22CE] hover:underline cursor-pointer"
              >
                + Schedule a task
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {todaysSchedule.map((task) => (
                <div
                  key={task._id}
                  className="p-3.5 rounded-xl bg-white/90 border border-[#BAE6FD] flex items-center justify-between gap-3 shadow-sm"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-800 truncate">{task.title}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {task.startTime
                        ? `${task.startTime}${task.endTime ? ` – ${task.endTime}` : ''}`
                        : 'All day'}{' '}
                      • {task.category}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${getStatusBadgeClass(
                      task.status
                    )}`}
                  >
                    {task.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Productivity Overview */}
        <div className="mylog-card mylog-card-lavender p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-extrabold font-display text-slate-800 flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-white border border-[#D8B4FE] flex items-center justify-center shadow-sm">
                <TrendingUp className="w-4 h-4 text-[#7E22CE]" />
              </div>
              Productivity Overview
            </h2>
            <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-[#FEF9C3] text-[#854D0E] border border-[#FDE047]">
              {pct}% Rate
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-6">
            <div className="p-3.5 rounded-xl bg-white/90 border border-[#BAE6FD] shadow-sm">
              <div className="text-[11px] font-medium text-slate-500">Completed</div>
              <div className="text-xl font-extrabold font-display text-[#0284C7] mt-0.5">
                {stats?.completedTasks ?? 0}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white/90 border border-[#FDE047] shadow-sm">
              <div className="text-[11px] font-medium text-slate-500">Pending</div>
              <div className="text-xl font-extrabold font-display text-[#A16207] mt-0.5">
                {stats?.pendingTasks ?? 0}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white/90 border border-[#D8B4FE] shadow-sm">
              <div className="text-[11px] font-medium text-slate-500">Completion</div>
              <div className="text-xl font-extrabold font-display text-[#7E22CE] mt-0.5">
                {pct}%
              </div>
            </div>
          </div>

          <div className="text-xs font-semibold text-slate-600 mb-3">
            Weekly Activity (Last 7 Days)
          </div>
          <div className="grid grid-cols-7 gap-2.5 items-end h-32 pt-2">
            {weeklyActivity.map((day) => {
              const totalH = Math.round((day.total / maxWeekly) * 100);
              const compH = Math.round((day.completed / maxWeekly) * 100);
              return (
                <div key={day.date} className="flex flex-col items-center h-full justify-end gap-2 group">
                  <div className="w-full max-w-[32px] h-24 bg-white/90 rounded-xl relative overflow-hidden flex items-end border border-[#D8B4FE]">
                    <div
                      className="w-full bg-[#FEF08A]/75 absolute bottom-0 transition-all duration-500"
                      style={{ height: `${totalH}%` }}
                      title={`Total: ${day.total}`}
                    />
                    <div
                      className="w-full bg-gradient-to-t from-[#7DD3FC] to-[#C084FC] relative z-10 transition-all duration-500 rounded-t-md"
                      style={{ height: `${compH}%` }}
                      title={`Completed: ${day.completed}`}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-600 group-hover:text-[#7E22CE] transition-colors">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Upcoming Deadlines, Recent Activities & Project Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="mylog-card mylog-card-yellow p-6">
          <h2 className="text-base font-extrabold font-display text-slate-800 flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-white border border-[#FDE047] flex items-center justify-center shadow-sm">
              <CalendarClock className="w-4 h-4 text-[#A16207]" />
            </div>
            Upcoming Deadlines
          </h2>
          {deadlines.length === 0 ? (
            <p className="text-sm text-slate-600 py-8 text-center">No upcoming deadlines.</p>
          ) : (
            <div className="space-y-2.5">
              {deadlines.slice(0, 6).map((d) => (
                <div
                  key={`${d.type}-${d.id}`}
                  className="p-3 rounded-xl bg-white/90 border border-[#FDE047]/80 flex items-center justify-between gap-3 shadow-sm"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-800 truncate">{d.title}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {d.type} • {d.meta}
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#0284C7] shrink-0">
                    {formatDate(d.date)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mylog-card bg-white/95 border-[#BAE6FD] p-6">
          <h2 className="text-base font-extrabold font-display text-slate-800 flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-[#E0F2FE] border border-[#7DD3FC] flex items-center justify-center shadow-sm">
              <Activity className="w-4 h-4 text-[#0284C7]" />
            </div>
            Recent Activities
          </h2>
          {activities.length === 0 ? (
            <p className="text-sm text-slate-600 py-8 text-center">No recent activity yet.</p>
          ) : (
            <div className="space-y-2.5">
              {activities.slice(0, 6).map((a) => (
                <div
                  key={`${a.type}-${a.id}`}
                  className="p-3 rounded-xl bg-[#F0F9FF]/70 border border-[#BAE6FD] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-800 truncate">{a.title}</div>
                    <div className="text-[11px] text-slate-500">
                      {a.type} • {formatDate(a.updatedAt)}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${getStatusBadgeClass(
                      a.status
                    )}`}
                  >
                    {a.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mylog-card mylog-card-lavender p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-extrabold font-display text-slate-800 flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-white border border-[#D8B4FE] flex items-center justify-center shadow-sm">
                <FolderKanban className="w-4 h-4 text-[#7E22CE]" />
              </div>
              Project Overview
            </h2>
            <button
              onClick={() => navigate('/projects')}
              className="text-xs font-bold text-[#7E22CE] hover:underline cursor-pointer"
            >
              All
            </button>
          </div>
          {projects.length === 0 ? (
            <p className="text-sm text-slate-600 py-8 text-center">No active projects yet.</p>
          ) : (
            <div className="space-y-3">
              {projects.map((p) => (
                <div
                  key={p._id}
                  onClick={() => navigate('/projects')}
                  className="p-3 rounded-xl bg-white/90 border border-[#D8B4FE] hover:border-[#7DD3FC] cursor-pointer transition space-y-2 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 truncate">{p.name}</span>
                    <span className="text-[11px] font-extrabold text-[#0284C7]">{p.overallProgress}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#E0F2FE] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#7DD3FC] to-[#C084FC] rounded-full transition-all duration-500"
                      style={{ width: `${p.overallProgress}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
