import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Settings,
  ShieldCheck,
  LogOut
} from 'lucide-react';

export default function StudioHeader({
  user,
  activeTab = 'home', // 'home' | 'dashboard'
  onGoHome,
  onOpenDashboard,
  onLaunchDemo,
  onLogout
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const displayName = user?.name || 'Educator';
  const initial = displayName.charAt(0).toUpperCase();
  const isGuest = user?.provider === 'guest' || user?.id === 'guest' || user?.provider === 'Guest';
  const subtitle = user?.email || (user?.phone ? `${user.phone}` : isGuest ? 'Guest Trial' : 'Google Account');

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
    <header className="sticky top-0 z-40 w-full bg-[#070b18]/85 backdrop-blur-xl border-b border-white/[0.08]">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
        {/* Left — Brand Identity */}
        <button
          type="button"
          onClick={onGoHome || onOpenDashboard}
          className="flex items-center gap-3 text-left group/logo focus:outline-none shrink-0"
        >
          <div className="w-8 h-8 rounded-lg bg-[#0d142b] border border-cyan-400/40 flex items-center justify-center text-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.2)] group-hover/logo:border-cyan-300 transition-colors">
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 19l7-7 3 3-7 7-3-3z" />
              <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
              <path d="M2 2l7.586 7.586" />
              <circle cx="11" cy="11" r="2" />
            </svg>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-base font-extrabold tracking-[0.14em] uppercase text-white">
              ITF
            </span>
            <span className="text-[10px] font-bold tracking-[0.16em] uppercase text-cyan-300/80 border border-cyan-400/25 bg-cyan-500/10 px-2 py-0.5 rounded-full">
              STUDIO
            </span>
          </div>
        </button>

        {/* Center — Uppercase Pill Navigation */}
        <nav className="hidden md:flex items-center gap-6 text-xs font-semibold tracking-[0.14em] uppercase">
          <button
            type="button"
            onClick={onGoHome}
            className={
              activeTab === 'home'
                ? 'px-4 py-1.5 rounded-full border border-cyan-400/60 bg-cyan-500/10 text-white shadow-[0_0_16px_rgba(34,211,238,0.22)] relative transition-all'
                : 'text-slate-400 hover:text-white transition-colors px-2 py-1.5'
            }
          >
            <span>HOMEPAGE</span>
            {activeTab === 'home' && (
              <span className="absolute -bottom-[1px] left-1/2 -translate-x-1/2 w-8 h-[2px] rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenDashboard}
            className={
              activeTab === 'dashboard'
                ? 'px-4 py-1.5 rounded-full border border-cyan-400/60 bg-cyan-500/10 text-white shadow-[0_0_16px_rgba(34,211,238,0.22)] relative transition-all'
                : 'text-slate-400 hover:text-white transition-colors px-2 py-1.5'
            }
          >
            <span>WORK DASHBOARD</span>
            {activeTab === 'dashboard' && (
              <span className="absolute -bottom-[1px] left-1/2 -translate-x-1/2 w-8 h-[2px] rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
            )}
          </button>
        </nav>

        {/* Right — Hover/Click Profile Dropdown */}
        <div className="flex items-center">
          {/* Profile Avatar Pill */}
          <div className="group relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen((prev) => !prev)}
              className="border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] rounded-full px-2.5 py-1 flex items-center gap-2 cursor-pointer transition-colors"
            >
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-cyan-500 to-indigo-600 flex items-center justify-center text-[11px] font-bold text-white">
                {initial}
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-white transition-colors" />
            </button>

            {/* Dropdown Menu (opens on hover AND click) */}
            <div
              className={`absolute right-0 top-full mt-2 w-60 rounded-2xl bg-[#0f162e]/95 backdrop-blur-xl border border-white/15 shadow-2xl p-3 z-50 transition-all duration-200 ${
                dropdownOpen
                  ? 'opacity-100 visible translate-y-0'
                  : 'opacity-0 invisible translate-y-1 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0'
              }`}
            >
              <div className="px-2 py-1.5">
                <div className="text-xs font-bold text-white truncate">User: {displayName}</div>
                <div className="text-[11px] text-slate-400 truncate mt-0.5">{subtitle}</div>
              </div>

              <div className="mt-2 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen(false);
                    onOpenDashboard?.();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors text-left"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-400" />
                  <span>Dashboard Settings</span>
                </button>

                <div className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs">
                  <span className="flex items-center gap-1.5 text-slate-300 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Sub:</span>
                  </span>
                  <span className="font-bold text-emerald-400 text-[11px]">
                    {isGuest ? 'Guest Trial' : 'Pro Active'}
                  </span>
                </div>
              </div>

              <div className="border-t border-white/10 my-2" />

              {onLogout && (
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen(false);
                    onLogout();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-sm font-medium transition"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
