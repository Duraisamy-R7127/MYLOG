import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Delete,
  Eye,
  EyeOff,
  CheckSquare,
  Trophy,
  FolderKanban,
  FileText,
  ArrowRight,
  Lock,
  TrendingUp,
  CalendarClock,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { usePinLock } from '../../context/PinLockContext';

import workspaceImg from '../../assets/collage/workspace.jpg';
import studentsImg from '../../assets/collage/students.jpg';
import codingImg from '../../assets/collage/coding.jpg';
import collaborationImg from '../../assets/collage/collaboration.jpg';
import planningImg from '../../assets/collage/planning.jpg';
import achievementImg from '../../assets/collage/achievement.jpg';
import mylogLogoImg from '../../assets/mylog-logo.jpg';

import './pinLanding.css';

const FEATURES = [
  {
    num: '01',
    icon: CheckSquare,
    title: 'Daily Productivity',
    desc: 'Manage tasks and deadlines.',
    cardClass: 'mylog-card-sky',
    iconBg: 'bg-[#E0F2FE] border-[#7DD3FC] text-[#0284C7]',
  },
  {
    num: '02',
    icon: Trophy,
    title: 'Hackathon Tracker',
    desc: 'Never miss important rounds.',
    cardClass: 'mylog-card-lavender',
    iconBg: 'bg-[#F3E8FF] border-[#D8B4FE] text-[#7E22CE]',
  },
  {
    num: '03',
    icon: FolderKanban,
    title: 'Project Workspace',
    desc: 'Track every stage of progress.',
    cardClass: 'mylog-card-yellow',
    iconBg: 'bg-[#FEF9C3] border-[#FDE047] text-[#A16207]',
  },
  {
    num: '04',
    icon: FileText,
    title: 'Smart File Library',
    desc: 'Keep important documents together.',
    cardClass: 'bg-white/95 border border-sky-200',
    iconBg: 'bg-[#E0F2FE] border-[#BAE6FD] text-[#0369A1]',
  },
];

const MyLogLogoMark = ({ size = 40 }) => (
  <img
    src={mylogLogoImg}
    alt="MYLOG Logo"
    style={{ width: size, height: size }}
    className="rounded-xl object-cover shrink-0 border-2 border-[#BAE6FD] shadow-md shadow-sky-200/60"
  />
);

const PinLockScreen = () => {
  const { user, pinStatus } = useAuth();
  const { unlockWithPin } = usePinLock();
  const pinLength = user?.pinLength || pinStatus?.pinLength || 4;

  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const handleMouseMove = (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * -10;
      const y = (e.clientY / window.innerHeight - 0.5) * -10;
      setParallax({ x, y });
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const submitPin = useCallback(
    async (pinValue) => {
      if (verifying) return;
      setVerifying(true);
      setErrorMsg('');
      try {
        await unlockWithPin(pinValue);
        toast.success('Welcome to MYLOG!');
      } catch (err) {
        const msg = err.response
          ? err.response.data?.message || 'Incorrect PIN. Please try again.'
          : 'Cannot connect to server. Please check your backend or internet connection.';
        setErrorMsg(msg);
        toast.error(msg);
        setPin('');
      } finally {
        setVerifying(false);
      }
    },
    [unlockWithPin, verifying]
  );

  const handleDigit = useCallback(
    (digit) => {
      if (verifying) return;
      setErrorMsg('');
      setPin((prev) => (prev.length >= pinLength ? prev : prev + digit));
    },
    [pinLength, verifying]
  );

  const handleBackspace = useCallback(() => {
    if (verifying) return;
    setErrorMsg('');
    setPin((prev) => prev.slice(0, -1));
  }, [verifying]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (/^\d$/.test(e.key)) handleDigit(e.key);
      else if (e.key === 'Backspace') handleBackspace();
      else if (e.key === 'Enter' && pin.length === pinLength) submitPin(pin);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDigit, handleBackspace, pin, pinLength, submitPin]);

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (pin.length !== pinLength) {
      setErrorMsg(`Please enter your ${pinLength}-digit PIN.`);
      return;
    }
    submitPin(pin);
  };

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="pin-landing-root">
      {/* Editorial Masonry Collage */}
      <div
        className="pin-collage-masonry"
        style={{ transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0)` }}
        aria-hidden="true"
      >
        <div className="pin-collage-tile pin-tile-hero-1" style={{ backgroundImage: `url(${workspaceImg})` }} />
        <div className="pin-collage-tile pin-tile-med-1" style={{ backgroundImage: `url(${studentsImg})` }} />
        <div className="pin-collage-tile pin-tile-hero-2" style={{ backgroundImage: `url(${codingImg})` }} />
        <div className="pin-collage-tile pin-tile-small-1" style={{ backgroundImage: `url(${planningImg})` }} />
        <div className="pin-collage-tile pin-tile-med-2" style={{ backgroundImage: `url(${collaborationImg})` }} />
        <div className="pin-collage-tile pin-tile-med-3" style={{ backgroundImage: `url(${achievementImg})` }} />
      </div>

      {/* Pastel Veil */}
      <div className="pin-pastel-overlay" aria-hidden="true" />
      <div className="pin-particle pin-particle-1" aria-hidden="true" />
      <div className="pin-particle pin-particle-2" aria-hidden="true" />
      <div className="pin-particle pin-particle-3" aria-hidden="true" />
      <div className="pin-particle pin-particle-4" aria-hidden="true" />

      <div className="pin-landing-content">
        {/* Top Pastel Header */}
        <header className="w-full max-w-[1360px] mx-auto px-5 sm:px-8 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <MyLogLogoMark size={40} />
            <div>
              <div className="text-base font-extrabold tracking-wider text-slate-800 leading-tight">
                MYLOG
              </div>
              <div className="text-[11px] font-medium text-slate-600">Your Personal Productivity Hub</div>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="hidden md:inline-block px-3 py-1 rounded-full bg-white/85 border border-[#BAE6FD] font-semibold text-slate-700 shadow-sm">
              {formattedDate}
            </span>
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF9C3] border border-[#FDE047] text-[11px] font-bold text-[#854D0E] shadow-sm">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>PIN Protected</span>
            </div>
          </div>
        </header>

        {/* Main Hero + Preview + PIN Card */}
        <main className="w-full max-w-[1360px] mx-auto px-5 sm:px-8 py-2 flex-1 flex items-center">
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-center">
            {/* Left Hero */}
            <section className="lg:col-span-6 space-y-4 text-left pin-animate-hero">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#F3E8FF] border border-[#D8B4FE] text-[11px] font-bold tracking-widest text-[#6B21A8] uppercase shadow-sm">
                <span className="w-2 h-2 rounded-full bg-[#7DD3FC]" />
                YOUR PERSONAL PRODUCTIVITY HUB
              </div>

              <h1 className="text-3xl sm:text-4xl xl:text-[46px] font-extrabold tracking-tight text-slate-800 leading-[1.1]">
                Take Control.
                <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0284C7] via-[#7E22CE] to-[#0284C7]">
                  Make Progress.
                </span>
              </h1>

              <p className="text-sm sm:text-[15px] text-slate-600 max-w-lg leading-relaxed font-medium">
                One bright, intelligent workspace for your daily tasks, hackathons, projects, ideas,
                and important documents.
              </p>

              {/* 2x2 Pastel Feature Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl pt-1">
                {FEATURES.map((f) => {
                  const Icon = f.icon;
                  return (
                    <div
                      key={f.num}
                      className={`rounded-2xl p-3.5 flex items-start gap-3 shadow-sm hover:-translate-y-0.5 transition-all ${f.cardClass}`}
                    >
                      <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${f.iconBg}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-extrabold text-slate-800 tracking-wide">
                          {f.num} – {f.title}
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5 leading-snug">{f.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="inline-flex flex-wrap items-center gap-4 px-4 py-2 rounded-2xl bg-white/90 border border-[#BAE6FD] text-xs text-slate-600 shadow-sm">
                <span className="flex items-center gap-1.5 text-[#0369A1] font-bold">
                  <TrendingUp className="w-3.5 h-3.5" />
                  Unified Workspace
                </span>
                <span className="h-3 w-px bg-sky-200" />
                <span>Tasks • Hackathons • Projects • Storage</span>
              </div>
            </section>

            {/* Right Preview + Pastel Glassmorphism PIN Card */}
            <section className="lg:col-span-6 flex items-center justify-center lg:justify-end gap-5 pin-animate-card">
              <div
                className="hidden xl:flex flex-col gap-3 w-[220px] shrink-0 pointer-events-none select-none"
                aria-hidden="true"
              >
                <div className="pin-preview-card p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-800">Today&apos;s Tasks</span>
                    <span className="text-[#0284C7] font-extrabold">3 / 4</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#E0F2FE] overflow-hidden">
                    <div className="h-full w-3/4 bg-gradient-to-r from-[#7DD3FC] to-[#C084FC] rounded-full" />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-600">
                    <span>Weekly Progress</span>
                    <span className="text-[#7E22CE] font-bold">88%</span>
                  </div>
                </div>

                <div className="pin-preview-card p-3.5 space-y-2 bg-gradient-to-br from-white/95 to-[#FAF5FF]/90">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800">
                    <FolderKanban className="w-3.5 h-3.5 text-[#7E22CE]" />
                    <span>Active Project</span>
                  </div>
                  <div className="text-[11px] text-slate-600 flex justify-between">
                    <span>Level 4 • Dev</span>
                    <span className="text-[#0284C7] font-bold">68%</span>
                  </div>
                  <div className="pt-1.5 border-t border-sky-100 flex items-center justify-between text-[10px] text-slate-600">
                    <span className="flex items-center gap-1">
                      <CalendarClock className="w-3 h-3 text-[#0284C7]" /> Hackathon R2
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-[#FEF9C3] text-[#854D0E] font-bold">
                      2d left
                    </span>
                  </div>
                </div>
              </div>

              {/* PIN Auth Panel */}
              <div className="pin-auth-wrapper w-full max-w-[370px]">
                <div className="pin-auth-card p-6 sm:p-7 text-center">
                  <div className="flex justify-center mb-3">
                    <MyLogLogoMark size={46} />
                  </div>

                  <h2 className="text-xl font-extrabold text-slate-800">Welcome Back</h2>
                  <p className="text-xs text-slate-500 mt-1 mb-5">
                    Your workspace is waiting for you.
                  </p>

                  <form onSubmit={handleFormSubmit} className="space-y-4">
                    <div className="relative flex items-center justify-center">
                      <div className="flex justify-center gap-2.5">
                        {Array.from({ length: pinLength }).map((_, idx) => {
                          const filled = idx < pin.length;
                          const isNext = idx === pin.length && !verifying;
                          return (
                            <div
                              key={idx}
                              className={`pin-digit-box w-11 h-12 rounded-xl border-2 flex items-center justify-center text-lg font-extrabold ${
                                filled
                                  ? 'pin-digit-active text-[#6B21A8]'
                                  : isNext
                                  ? 'border-[#BAE6FD] bg-[#F0F9FF] text-slate-400'
                                  : 'border-sky-100 bg-white text-slate-400'
                              }`}
                            >
                              {filled ? (showPin ? pin[idx] : '•') : ''}
                            </div>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowPin((s) => !s)}
                        className="absolute right-0 p-2 rounded-lg text-slate-500 hover:text-slate-800 cursor-pointer"
                        title={showPin ? 'Hide PIN' : 'Show PIN'}
                        aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                      >
                        {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    {errorMsg && (
                      <p className="text-xs font-semibold text-[#854D0E] bg-[#FEF9C3] border border-[#FDE047] rounded-xl py-1.5 px-3">
                        {errorMsg}
                      </p>
                    )}

                    <div className="grid grid-cols-3 gap-2.5 max-w-[248px] mx-auto">
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                        <button
                          key={d}
                          type="button"
                          disabled={verifying}
                          onClick={() => handleDigit(d)}
                          className="pin-key-btn h-11 rounded-xl text-base font-bold cursor-pointer disabled:opacity-50"
                        >
                          {d}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={verifying}
                        onClick={() => {
                          setPin('');
                          setErrorMsg('');
                        }}
                        className="pin-key-btn h-11 rounded-xl text-xs font-semibold text-slate-600 cursor-pointer"
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        disabled={verifying}
                        onClick={() => handleDigit('0')}
                        className="pin-key-btn h-11 rounded-xl text-base font-bold cursor-pointer disabled:opacity-50"
                      >
                        0
                      </button>
                      <button
                        type="button"
                        disabled={verifying}
                        onClick={handleBackspace}
                        className="pin-key-btn h-11 rounded-xl flex items-center justify-center text-slate-600 cursor-pointer"
                        aria-label="Backspace"
                      >
                        <Delete className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={verifying || pin.length !== pinLength}
                      className="mylog-btn-primary w-full py-2.5 flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <span>{verifying ? 'Unlocking...' : 'Unlock MyLog'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>

                  <div className="mt-4 pt-3 border-t border-sky-100 flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-500">
                    <Lock className="w-3.5 h-3.5 text-[#0284C7]" />
                    <span>Protected Personal Workspace</span>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </main>

        {/* Bottom Footer */}
        <footer className="w-full border-t border-sky-200/70 bg-white/75 backdrop-blur-md">
          <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-2.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600">
            <div className="flex items-center gap-2 font-extrabold text-slate-800 tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0284C7]" />
              <span>MYLOG</span>
            </div>
            <div className="font-medium">Plan Better • Stay Organized • Achieve More</div>
            <div>Your Personal Productivity Hub</div>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default PinLockScreen;
