import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  CheckSquare,
  Calendar,
  Bell,
  Trophy,
  FolderKanban,
  Lightbulb,
  Code2,
  BookOpen,
  FileText,
  Award,
  FileUser,
  User,
  Settings,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Lock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePinLock } from '../context/PinLockContext';
import { useNotifications } from '../context/NotificationContext';
import { buildAuthedFileUrl } from '../services/api';
import mylogLogoImg from '../assets/mylog-logo.jpg';

const NAV_SECTIONS = [
  {
    title: 'MAIN',
    items: [
      { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { label: "Today's Works", path: '/tasks', icon: CheckSquare },
      { label: 'Calendar', path: '/calendar', icon: Calendar },
      { label: 'Notifications', path: '/notifications', icon: Bell, showBadge: true },
    ],
  },
  {
    title: 'ACTIVITIES',
    items: [
      { label: 'Hackathons', path: '/hackathons', icon: Trophy },
      { label: 'My Projects', path: '/projects', icon: FolderKanban },
      { label: 'My Ideas', path: '/ideas', icon: Lightbulb },
      { label: 'LeetCode', path: '/leetcode', icon: Code2 },
      { label: 'My Data Structures', path: '/data-structures', icon: BookOpen },
    ],
  },
  {
    title: 'MY STORAGE',
    items: [
      { label: 'Important Files', path: '/files', icon: FileText },
      { label: 'My Certificates', path: '/certificates', icon: Award },
      { label: 'My Resume', path: '/resume', icon: FileUser },
    ],
  },
  {
    title: 'SETTINGS',
    items: [
      { label: 'Profile', path: '/profile', icon: User },
      { label: 'Settings', path: '/settings', icon: Settings },
    ],
  },
];

const MyLogLogo = () => (
  <img
    src={mylogLogoImg}
    alt="MYLOG Logo"
    className="w-9 h-9 rounded-xl object-cover shrink-0 border-2 border-[#BAE6FD] shadow-sm"
  />
);

const MainLayout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();
  const { lockNow } = usePinLock();
  const { unreadCount } = useNotifications();
  const location = useLocation();

  const hasAvatar = Boolean(user?.profilePicture?.blobId || user?.profilePicture?.storagePath);
  const avatarUrl = hasAvatar ? buildAuthedFileUrl('/auth/profile/picture') : null;

  const activeItem = NAV_SECTIONS.flatMap((s) => s.items).find((i) =>
    location.pathname.startsWith(i.path)
  );

  const renderSidebarContent = (isMobile = false) => (
    <div
      className="flex flex-col h-full backdrop-blur-xl border-r border-[#BAE6FD]/70"
      style={{
        background:
          'linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(240,249,255,0.94) 45%, rgba(250,245,255,0.94) 100%)',
      }}
    >
      {/* Brand Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-[#BAE6FD]/60 bg-white/70">
        <div className="flex items-center gap-3 overflow-hidden">
          <MyLogLogo />
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="text-base font-extrabold font-display tracking-wider text-slate-800 leading-tight">
                MYLOG
              </div>
              <div className="text-[10.5px] font-medium text-slate-500 truncate">
                Your Personal Productivity Hub
              </div>
            </div>
          )}
        </div>
        {isMobile ? (
          <button
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-[#E0F2FE]"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-xl text-slate-500 hover:text-[#0284C7] hover:bg-[#E0F2FE] transition cursor-pointer"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title}>
            {(!collapsed || isMobile) && (
              <div className="px-3 mb-2 text-[10px] font-extrabold tracking-[0.14em] text-[#7E22CE]/75 uppercase">
                {section.title}
              </div>
            )}
            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => isMobile && setMobileOpen(false)}
                    title={collapsed && !isMobile ? item.label : undefined}
                    className={({ isActive }) =>
                      `group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] transition-all duration-150 ${
                        isActive
                          ? 'bg-gradient-to-r from-[#E0F2FE] via-[#F3E8FF] to-[#FEF9C3]/75 text-slate-900 font-bold shadow-sm border border-[#BAE6FD]'
                          : 'text-slate-600 font-medium hover:text-slate-900 hover:bg-white/80'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-[#0284C7] to-[#7E22CE]" />
                        )}
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                            isActive
                              ? 'bg-white text-[#0284C7] shadow-sm border border-[#BAE6FD]'
                              : 'bg-white/90 text-[#7E22CE] border border-[#E9D5FF] group-hover:bg-[#E0F2FE] group-hover:text-[#0284C7]'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        {(!collapsed || isMobile) && (
                          <span className="flex-1 truncate">{item.label}</span>
                        )}
                        {item.showBadge && unreadCount > 0 && (
                          <span className="px-1.5 py-0.5 text-[10px] font-extrabold rounded-full bg-[#FEF08A] text-[#854D0E] border border-[#FDE047]">
                            {unreadCount > 99 ? '99+' : unreadCount}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom User & Lock Section */}
      <div className="p-3 border-t border-[#BAE6FD]/60 space-y-2.5 bg-white/70">
        <NavLink
          to="/profile"
          onClick={() => isMobile && setMobileOpen(false)}
          className="flex items-center gap-3 px-2.5 py-2 rounded-xl bg-gradient-to-r from-white to-[#FEF9C3]/55 border border-[#BAE6FD] hover:border-[#C084FC] transition shadow-sm"
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={user?.fullName}
              className="w-9 h-9 rounded-xl object-cover shrink-0 border border-[#BAE6FD]"
            />
          ) : (
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#BAE6FD] to-[#E9D5FF] text-slate-800 font-extrabold text-xs flex items-center justify-center shrink-0">
              {user?.fullName?.charAt(0)?.toUpperCase() || 'M'}
            </div>
          )}
          {(!collapsed || isMobile) && (
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-slate-800 truncate">{user?.fullName}</div>
              <div className="text-[11px] text-slate-500 truncate">
                {user?.collegeName || 'Personal Workspace'}
              </div>
            </div>
          )}
        </NavLink>

        {user?.pinEnabled && (
          <button
            onClick={lockNow}
            title="Lock App"
            className="w-full mylog-btn-secondary flex items-center justify-center gap-2 py-2 text-xs"
          >
            <Lock className="w-3.5 h-3.5 text-[#7E22CE]" />
            {(!collapsed || isMobile) && <span>Lock App</span>}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex mylog-app-bg text-[var(--text-primary)]">
      <aside
        className={`hidden md:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[84px]' : 'w-[268px]'
        } sticky top-0 h-screen z-30`}
      >
        {renderSidebarContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-slate-900/25 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{renderSidebarContent(true)}</div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {/* Pastel Header Bar */}
        <header
          className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-6 lg:px-8 py-3 backdrop-blur-xl border-b border-[#BAE6FD]/70"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,255,255,0.90) 0%, rgba(224,242,254,0.85) 50%, rgba(243,232,255,0.85) 100%)',
          }}
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-xl bg-white border border-[#BAE6FD] text-slate-700"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <div className="text-sm font-extrabold font-display text-slate-800">
                {activeItem?.label || 'MYLOG'}
              </div>
              <div className="hidden sm:block text-[11px] font-medium text-slate-500">
                {new Date().toLocaleDateString('en-US', {
                  weekday: 'long',
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <NavLink
              to="/notifications"
              className="relative p-2 rounded-xl bg-white border border-[#BAE6FD] hover:border-[#C084FC] text-[#0284C7] transition shadow-sm"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.2 text-[10px] font-extrabold rounded-full bg-[#FEF08A] text-[#854D0E] border border-[#FDE047] shadow-sm">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </NavLink>

            {user?.pinEnabled && (
              <button
                onClick={lockNow}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#E9D5FF] hover:border-[#C084FC] text-xs font-semibold text-slate-700 transition cursor-pointer shadow-sm"
                title="Lock Workspace"
              >
                <Lock className="w-3.5 h-3.5 text-[#7E22CE]" />
                <span>Lock</span>
              </button>
            )}
          </div>
        </header>

        <main
          key={location.pathname}
          className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto mylog-page-enter"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
