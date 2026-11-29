import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Settings, ShieldCheck, LogOut } from 'lucide-react';

export default function StudioHeader({
  user,
  activeTab = 'home',
  onGoHome,
  onOpenDashboard,
  onLaunchDemo,
  onLogout
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const displayName = user?.name || 'Educator';
  const firstName = displayName.split(' ')[0] || displayName;
  const initial = firstName.charAt(0).toUpperCase();
  const isGuest = user?.provider === 'guest' || user?.id === 'guest' || user?.provider === 'Guest';
  const subtitle = user?.email || (user?.phone ? user.phone : isGuest ? 'Guest Trial' : 'Verified Educator');

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleWorkflowClick = () => {
    const el = document.getElementById('invisible-workflow');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (onGoHome) {
      onGoHome();
      setTimeout(() => {
        document.getElementById('invisible-workflow')?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#070b18]/88 backdrop-blur-xl border-b border-white/[0.07]">
      <div className="w-full px-4 sm:px-8 lg:px-10 h-16 flex items-center justify-between gap-6">

        {/* Left — Enhanced Brand Logo */}
        <button
          type="button"
          onClick={onGoHome || onOpenDashboard}
          className="flex items-center gap-3.5 cursor-pointer group focus:outline-none shrink-0"
        >
          {/* Custom Glowing Brand Icon */}
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0e1730] to-[#080d1d] border border-cyan-400/45 shadow-[0_0_20px_rgba(34,211,238,0.28)] group-hover:border-cyan-300 group-hover:shadow-[0_0_26px_rgba(34,211,238,0.45)] flex items-center justify-center transition-all shrink-0">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <defs>
                <linearGradient id="nibGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#22d3ee" />
                  <stop offset="100%" stopColor="#818cf8" />
                </linearGradient>
              </defs>
              {/* Pen nib */}
              <path
                d="M10 2 L15.5 8.5 L10 11 L4.5 8.5 Z"
                stroke="url(#nibGrad)"
                strokeWidth="1.4"
                strokeLinejoin="round"
                fill="none"
              />
              <path
                d="M10 11 L10 17"
                stroke="url(#nibGrad)"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              {/* Teaching wave */}
              <path
                d="M4 15 Q7 12.5, 10 14 Q13 15.5, 16 13"
                stroke="#22d3ee"
                strokeWidth="1.1"
                strokeLinecap="round"
                fill="none"
                opacity="0.65"
              />
            </svg>
          </div>

          {/* Wordmark */}
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-black tracking-[0.16em] text-white leading-none">ITF</span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold tracking-[0.14em] uppercase bg-cyan-500/15 text-cyan-300 border border-cyan-400/35">
                STUDIO
              </span>
            </div>
            <div className="text-[10px] tracking-[0.06em] text-slate-400 font-medium hidden sm:block leading-none mt-0.5">
              Invisible Teacher Flow
            </div>
          </div>
        </button>

        {/* Center — Navigation */}
        <nav className="hidden md:flex items-center gap-6 sm:gap-8 text-xs font-semibold tracking-[0.14em] uppercase">
          <button
            type="button"
            onClick={onGoHome}
            className={`relative transition-colors px-2 py-1.5 ${
              activeTab === 'home'
                ? 'text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {activeTab === 'home' && (
              <span className="absolute inset-0 rounded-full border border-cyan-400/60 bg-cyan-500/10 shadow-[0_0_16px_rgba(34,211,238,0.22)]" />
            )}
            <span className="relative">HOMEPAGE</span>
            {activeTab === 'home' && (
              <span className="absolute -bottom-[1px] left-1/2 -translate-x-1/2 w-6 h-[2px] rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenDashboard}
            className={`relative transition-colors px-2 py-1.5 ${
              activeTab === 'dashboard'
                ? 'text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {activeTab === 'dashboard' && (
              <span className="absolute inset-0 rounded-full border border-cyan-400/60 bg-cyan-500/10 shadow-[0_0_16px_rgba(34,211,238,0.22)]" />
            )}
            <span className="relative">WORK DASHBOARD</span>
            {activeTab === 'dashboard' && (
              <span className="absolute -bottom-[1px] left-1/2 -translate-x-1/2 w-6 h-[2px] rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
            )}
          </button>
        </nav>

        {/* Right — Profile Card Pill + Dropdown */}
        <div className="group relative shrink-0" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            className="flex items-center gap-3 pl-2 pr-3.5 py-1.5 rounded-full bg-[#0d1326]/90 hover:bg-[#131c36] border border-white/12 hover:border-cyan-400/40 shadow-[0_4px_20px_rgba(0,0,0,0.35)] transition-all cursor-pointer"
          >
            {/* Avatar with online dot */}
            <div className="relative shrink-0">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-500 to-indigo-500 text-white text-xs font-extrabold flex items-center justify-center shadow-inner">
                {initial}
              </div>
              <span className="w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#070b18] absolute -bottom-0.5 -right-0.5" />
            </div>

            {/* Name & plan */}
            <div className="hidden sm:flex flex-col text-left leading-tight">
              <span className="text-xs font-semibold text-white">{firstName}</span>
              <span className="text-[10px] font-medium text-cyan-300/90">
                {isGuest ? 'Guest Trial' : 'Pro Studio'}
              </span>
            </div>

            {/* Chevron */}
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 group-hover:text-white transition-all duration-200 ${
                dropdownOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {/* Dropdown */}
          <div
            className={`absolute right-0 top-full mt-2.5 w-64 rounded-2xl bg-[#0b1021]/95 backdrop-blur-xl border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.75)] p-3.5 space-y-2.5 z-50 transition-all duration-200 ${
              dropdownOpen
                ? 'opacity-100 visible translate-y-0'
                : 'opacity-0 invisible translate-y-1 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0'
            }`}
          >
            {/* User header */}
            <div className="px-1 pb-1">
              <div className="text-xs font-bold text-white truncate">{displayName}</div>
              <div className="text-[11px] text-slate-400 truncate mt-0.5">{subtitle}</div>
            </div>

            <div className="space-y-1">
              <button
                type="button"
                onClick={() => { setDropdownOpen(false); onOpenDashboard?.(); }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] transition-colors text-left"
              >
                <Settings className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Work Dashboard</span>
              </button>

              <div className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-emerald-500/[0.08] border border-emerald-500/20">
                <span className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Plan</span>
                </span>
                <span className="text-[11px] font-bold text-emerald-400">
                  {isGuest ? 'Guest Trial' : 'Pro Active'}
                </span>
              </div>
            </div>

            <div className="border-t border-white/[0.08]" />

            {onLogout && (
              <button
                type="button"
                onClick={() => { setDropdownOpen(false); onLogout(); }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-sm font-medium transition"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Logout</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
