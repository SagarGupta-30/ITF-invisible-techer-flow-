import React, { useState, useRef, useEffect } from 'react';
import {
  Home,
  LayoutDashboard,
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

  return (
    <header className="w-full max-w-7xl mx-auto px-4 sm:px-6 pt-4 relative z-40">
      <div className="rounded-2xl bg-[#0d1328]/80 backdrop-blur-xl border border-white/10 px-4 sm:px-5 py-3 flex items-center justify-between gap-4 shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
        {/* Left — Exact ITF Studio Brand Logo */}
        <button
          type="button"
          onClick={onGoHome || onOpenDashboard}
          className="flex items-center gap-3 text-left group/logo focus:outline-none"
        >
          <div className="w-10 h-10 rounded-xl bg-[#090e21] border border-indigo-500/50 shadow-[0_0_20px_rgba(99,102,241,0.35)] flex items-center justify-center text-indigo-400 shrink-0 group-hover/logo:border-indigo-400 transition-colors">
            <svg
              className="w-5 h-5"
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
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-extrabold tracking-tight text-white">ITF</span>
              <span className="px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                STUDIO
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium leading-tight">Invisible Teacher Flow</p>
          </div>
        </button>

        {/* Center — Segmented View Switcher */}
        <nav className="hidden md:flex items-center gap-1 bg-[#080c1c]/90 p-1 rounded-full border border-white/10">
          <button
            type="button"
            onClick={onGoHome}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all ${
              activeTab === 'home'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_0_20px_rgba(79,70,229,0.45)]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            <span>Welcome Home</span>
          </button>
          <button
            type="button"
            onClick={onOpenDashboard}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all ${
              activeTab === 'dashboard'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_0_20px_rgba(79,70,229,0.45)]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Work Dashboard</span>
          </button>
        </nav>

        {/* Right — Interactive Hover & Click Profile Dropdown */}
        <div className="group relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            className="flex items-center gap-2.5 bg-[#111833]/90 hover:bg-[#162044] border border-white/15 rounded-full pl-1.5 pr-3.5 py-1.5 cursor-pointer transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-xs font-bold text-white shadow-inner">
              {initial}
            </div>
            <span className="text-xs sm:text-sm font-semibold text-white max-w-[120px] truncate">
              {displayName}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-white transition-colors" />
          </button>

          {/* Dropdown Card (opens on hover AND click) */}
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
                  {isGuest ? 'Guest Trial • 1 Free' : 'Pro Active'}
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
    </header>
  );
}
