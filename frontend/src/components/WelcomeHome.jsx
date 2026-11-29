import React from 'react';
import {
  Sparkles,
  ArrowRight,
  Zap,
  Upload,
  Mic,
  Video,
  LogOut,
  LayoutDashboard,
  Home
} from 'lucide-react';

export default function WelcomeHome({
  user,
  isNewUser = false,
  onOpenDashboard,
  onTryDemo,
  onLogout
}) {
  const displayName = user?.name || 'Educator';
  const rawProvider = user?.provider || 'Email';
  const providerLabel =
    rawProvider === 'Mobile'
      ? 'Mobile OTP'
      : rawProvider === 'Guest'
        ? 'Guest Trial'
        : rawProvider;

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col relative overflow-hidden">
      {/* Ambient lighting */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[420px] bg-gradient-to-b from-indigo-600/15 via-sky-900/10 to-transparent blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-10 right-10 w-80 h-80 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* UNIFIED TOP HEADER */}
      <header className="w-full border-b border-slate-800/80 bg-[#0B1120]/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-18 flex items-center justify-between gap-4">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 p-0.5 shadow-lg shadow-indigo-500/20 flex items-center justify-center">
              <div className="w-full h-full bg-[#0B1120] rounded-[10px] flex items-center justify-center">
                <svg className="w-5 h-5 text-indigo-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 19l7-7 3 3-7 7-3-3z" />
                  <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
                  <path d="M2 2l7.586 7.586" />
                  <circle cx="11" cy="11" r="2" />
                </svg>
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-xl tracking-tight text-white">ITF</span>
                <span className="text-[11px] font-semibold tracking-wider text-indigo-400 uppercase bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20">
                  Invisible Teacher Flow
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium">AI SmartBoard Video Synthesis</p>
            </div>
          </div>

          {/* Navigation Pills */}
          <nav className="hidden md:flex items-center gap-1.5 p-1 rounded-full bg-slate-900/90 border border-slate-800">
            <button
              type="button"
              className="px-4 py-1.5 rounded-full text-xs font-semibold bg-indigo-600 text-white shadow-sm flex items-center gap-1.5"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Welcome Home</span>
            </button>
            <button
              type="button"
              onClick={onOpenDashboard}
              className="px-4 py-1.5 rounded-full text-xs font-semibold text-slate-400 hover:text-white transition-colors flex items-center gap-1.5"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Work Dashboard</span>
            </button>
          </nav>

          {/* User Pill & Logout */}
          <div className="flex items-center gap-3">
            {user && (
              <div className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-slate-900/90 border border-slate-700/80">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 to-sky-500 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {displayName.charAt(0).toUpperCase()}
                </div>
                <span className="text-xs font-semibold text-slate-200 max-w-[150px] truncate">
                  Welcome, {displayName}
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  {providerLabel}
                </span>
              </div>
            )}

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-semibold text-rose-300 hover:text-rose-200 transition-all"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* MAIN WELCOME HERO */}
      <main className="flex-1 max-w-5xl mx-auto px-6 py-16 flex flex-col items-center justify-center text-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-300 text-xs font-semibold mb-6">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <span>Signed in via {providerLabel}</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.15] mb-4">
          {isNewUser ? `Welcome Home, ${displayName}!` : `Welcome Back, ${displayName}!`}
        </h1>

        <p className="text-base sm:text-lg text-slate-400 max-w-2xl leading-relaxed mb-10">
          Your AI SmartBoard Studio is ready. Upload any question image and voice recording to generate a 60fps synchronized whiteboard lesson—or launch an instant sample preset.
        </p>

        {/* Primary & Secondary CTAs */}
        <div className="flex flex-col sm:flex-row items-center gap-4 mb-16">
          <button
            type="button"
            onClick={onOpenDashboard}
            className="px-7 py-4 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-indigo-600 hover:from-indigo-500 hover:to-indigo-400 text-white font-bold text-base shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-2.5"
          >
            <LayoutDashboard className="w-5 h-5" />
            <span>Open Work Dashboard →</span>
          </button>

          <button
            type="button"
            onClick={onTryDemo}
            className="px-6 py-4 rounded-xl bg-slate-800/85 hover:bg-slate-800 border border-slate-700 hover:border-indigo-500/40 text-slate-200 hover:text-white font-semibold text-sm transition-all flex items-center gap-2"
          >
            <Zap className="w-4 h-4 text-amber-400" />
            <span>Try Instant Demo Lesson →</span>
          </button>
        </div>

        {/* 3 Crisp Feature Cards */}
        <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          <div className="bg-[#151E32]/65 border border-slate-800 rounded-2xl p-6 hover:border-indigo-500/30 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center mb-4">
              <Upload className="w-5 h-5 text-indigo-400" />
            </div>
            <h3 className="text-base font-bold text-white mb-1.5">1. Upload Question &amp; Voice</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Drop any printed slide or handwritten notebook photo alongside your voice explanation.
            </p>
          </div>

          <div className="bg-[#151E32]/65 border border-slate-800 rounded-2xl p-6 hover:border-sky-500/30 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/25 flex items-center justify-center mb-4">
              <Mic className="w-5 h-5 text-sky-400" />
            </div>
            <h3 className="text-base font-bold text-white mb-1.5">2. Word-Level Voice Resonance</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Whisper-anchored timestamps keep highlights, diagrams, and equations locked to your voice.
            </p>
          </div>

          <div className="bg-[#151E32]/65 border border-slate-800 rounded-2xl p-6 hover:border-emerald-500/30 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center mb-4">
              <Video className="w-5 h-5 text-emerald-400" />
            </div>
            <h3 className="text-base font-bold text-white mb-1.5">3. 60fps Video Export</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Export crisp 1080p whiteboard lesson videos with synced teacher audio in a single click.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
