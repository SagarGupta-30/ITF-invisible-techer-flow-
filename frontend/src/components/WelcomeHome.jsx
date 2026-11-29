import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  Play,
  Upload,
  Mic,
  Video,
  MousePointer2
} from 'lucide-react';
import StudioHeader from './StudioHeader';
import StudioFooter from './StudioFooter';

export default function WelcomeHome({
  user,
  isNewUser = false,
  onOpenDashboard,
  onTryDemo,
  onLogout
}) {
  const displayName = user?.name || 'Educator';
  const firstName = displayName.split(' ')[0] || displayName;

  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [isDeckHovered, setIsDeckHovered] = useState(false);
  const [showDemoModal, setShowDemoModal] = useState(false);

  useEffect(() => {
    if (isDeckHovered) return;
    const timer = setInterval(() => {
      setActiveCardIndex((prev) => (prev + 1) % 3);
    }, 3400);
    return () => clearInterval(timer);
  }, [isDeckHovered]);

  // Esc key closes demo modal
  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape') setShowDemoModal(false); };
    if (showDemoModal) window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [showDemoModal]);

  const getSlotClasses = (cardIndex, activeBorderClass) => {
    const slot = (cardIndex - activeCardIndex + 3) % 3;
    if (slot === 0) {
      return `z-30 -translate-x-8 translate-y-2 scale-100 opacity-100 shadow-[0_24px_60px_rgba(0,0,0,0.8)] ${activeBorderClass}`;
    }
    if (slot === 1) {
      return 'z-20 translate-x-20 -translate-y-28 scale-[0.90] opacity-85 hover:opacity-100 cursor-pointer border-white/15';
    }
    return 'z-10 translate-x-16 translate-y-28 scale-[0.86] opacity-75 hover:opacity-95 cursor-pointer border-white/10';
  };

  return (
    <div className="min-h-screen bg-[#0c1120] text-slate-100 flex flex-col relative overflow-x-hidden">
      {/* Ambient lighting */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.10),rgba(99,102,241,0.06)_45%,transparent_80%)] pointer-events-none z-0" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[420px] bg-gradient-to-b from-indigo-500/[0.06] via-slate-900/[0.04] to-transparent blur-3xl pointer-events-none z-0" />
      <div className="absolute bottom-20 right-10 w-80 h-80 bg-emerald-500/[0.04] rounded-full blur-3xl pointer-events-none z-0" />

      {/* Seamless Radial-Masked AI Collaboration GIF Background */}
      <div className="fixed inset-0 flex items-center justify-center pointer-events-none select-none z-0 overflow-hidden">
        <img
          src="/ai-collab.gif"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = 'https://cdnl.iconscout.com/lottie/premium/thumb/ai-and-people-working-together-animation-gif-download-8797122.gif';
          }}
          alt=""
          aria-hidden="true"
          className="w-[780px] max-w-[90vw] opacity-[0.11] brightness-90 contrast-105 saturate-95 mix-blend-lighten [mask-image:radial-gradient(circle,black_38%,transparent_72%)]"
        />
      </div>

      {/* Subtle Academic Chalkboard / Equation Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 overflow-hidden opacity-[0.07] font-serif italic text-slate-200 z-0"
      >
        <div className="absolute top-28 left-10 text-2xl -rotate-3">dv/dx = e²</div>
        <div className="absolute top-44 left-1/4 text-xl rotate-2">f(x) = 0</div>
        <div className="absolute top-36 right-16 text-2xl rotate-3">E = mc²</div>
        <div className="absolute bottom-40 left-16 text-2xl rotate-1">a + b = 2c</div>
        <div className="absolute bottom-28 right-1/4 text-2xl -rotate-2">F = mv²/r</div>
        <div className="absolute top-1/2 left-12 text-lg -rotate-6">dy/dx = 2x</div>
      </div>

      {/* Shared Floating Glass Header */}
      <StudioHeader
        user={user}
        activeTab="home"
        onGoHome={() => { }}
        onOpenDashboard={onOpenDashboard}
        onLaunchDemo={onTryDemo}
        onLogout={onLogout}
      />

      {/* Main Content */}
      <main className="flex-1 relative z-10">
        {/* Two-Column Hero */}
        <section className="max-w-7xl mx-auto px-6 pt-12 pb-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Column */}
          <div className="lg:col-span-6">
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-white via-indigo-100 to-purple-200 bg-clip-text text-transparent leading-[1.15]">
              {isNewUser ? `Welcome, ${firstName}!` : `Welcome Back, ${firstName}!`}
            </h1>
            <p className="text-slate-300 text-base sm:text-lg mt-4 max-w-xl leading-relaxed drop-shadow-[0_2px_10px_rgba(7,11,24,0.95)]">
              Your AI SmartBoard Studio is ready. Upload any question image and voice recording to generate 60fps synchronized whiteboard lessons.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onOpenDashboard}
                className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-[#050811] font-bold shadow-[0_0_25px_rgba(34,211,238,0.35)] transition inline-flex items-center gap-2"
              >
                <span>Open Work Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowDemoModal(true)}
                className="px-6 py-3.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-slate-100 font-semibold transition inline-flex items-center gap-2"
              >
                <Play className="w-3.5 h-3.5 fill-current text-cyan-400" />
                <span>Try Instant Demo Lesson</span>
              </button>
            </div>
          </div>

          {/* Right Column — Wide-Range Orbital Swapping STEM Cards */}
          <div className="lg:col-span-6 flex flex-col items-center justify-center">
            <div
              className="relative h-[390px] sm:h-[420px] w-full flex items-center justify-center"
              onMouseEnter={() => setIsDeckHovered(true)}
              onMouseLeave={() => setIsDeckHovered(false)}
            >
              {/* Card 0: Mathematics */}
              <div
                onClick={() => setActiveCardIndex(0)}
                className={`absolute w-[340px] sm:w-[380px] rounded-2xl bg-[#090b10]/85 backdrop-blur-md border p-5 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${getSlotClasses(
                  0,
                  'border-pink-400/60'
                )}`}
              >
                <div className="flex items-center justify-between gap-4">
                  {/* Right-triangle SVG */}
                  <svg className="w-28 h-24 shrink-0" viewBox="0 0 120 100" fill="none">
                    <polygon
                      points="20,82 20,18 98,82"
                      stroke="#818cf8"
                      strokeWidth="2.5"
                      fill="rgba(99,102,241,0.12)"
                    />
                    <rect x="20" y="70" width="12" height="12" stroke="#38bdf8" strokeWidth="1.5" />
                    <text x="8" y="54" fill="#cbd5e1" fontSize="11" fontFamily="monospace">a</text>
                    <text x="55" y="95" fill="#cbd5e1" fontSize="11" fontFamily="monospace">b</text>
                    <text x="64" y="46" fill="#f472b6" fontSize="11" fontFamily="monospace">c</text>
                  </svg>
                  <div className="space-y-1.5 font-mono text-xs sm:text-sm text-slate-200 flex-1">
                    <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-pink-300 mb-1">
                      Mathematics
                    </div>
                    <div>a² + b² = c²</div>
                    <div>x = √(b² + 6c²)</div>
                  </div>
                </div>
              </div>

              {/* Card 1: Physics • Kinematics & Energy */}
              <div
                onClick={() => setActiveCardIndex(1)}
                className={`absolute w-[340px] sm:w-[380px] rounded-2xl bg-[#090b10]/85 backdrop-blur-md border p-5 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${getSlotClasses(
                  1,
                  'border-cyan-400/60'
                )}`}
              >
                <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 mb-3">
                  Physics • Kinematics &amp; Energy
                </div>
                <div className="grid grid-cols-2 gap-3 font-mono text-xs sm:text-sm text-slate-200">
                  <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">E = ½mv²</div>
                  <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">F = mv² / r</div>
                  <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">V = IR</div>
                  <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">s = ut + ½at²</div>
                </div>
              </div>

              {/* Card 2: Biology • Cell & DNA */}
              <div
                onClick={() => setActiveCardIndex(2)}
                className={`absolute w-[340px] sm:w-[380px] rounded-2xl bg-[#090b10]/85 backdrop-blur-md border p-5 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${getSlotClasses(
                  2,
                  'border-emerald-400/60'
                )}`}
              >
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 mb-2">
                  Biology • Cell &amp; DNA
                </div>
                <div className="flex items-center justify-between gap-4">
                  {/* Eukaryotic Cell SVG */}
                  <svg className="w-28 h-24 shrink-0" viewBox="0 0 110 90" fill="none">
                    <ellipse cx="52" cy="45" rx="42" ry="34" fill="rgba(56,189,248,0.14)" stroke="#34d399" strokeWidth="2" />
                    <circle cx="52" cy="44" r="14" fill="rgba(168,85,247,0.35)" stroke="#c084fc" strokeWidth="2" />
                    <circle cx="54" cy="43" r="5" fill="#e879f9" />
                    <ellipse cx="28" cy="36" rx="7" ry="4" transform="rotate(-25 28 36)" fill="#fb923c" opacity="0.85" />
                    <ellipse cx="75" cy="56" rx="7" ry="4" transform="rotate(20 75 56)" fill="#fb923c" opacity="0.85" />
                    <text x="6" y="14" fill="#94a3b8" fontSize="8">Mitochondria</text>
                    <text x="12" y="86" fill="#94a3b8" fontSize="8">Cell</text>
                  </svg>

                  {/* DNA Double-Helix SVG */}
                  <svg className="w-20 h-24 shrink-0" viewBox="0 0 60 90" fill="none">
                    <path d="M15 8 C45 22, 15 38, 45 52 C15 66, 45 80, 15 86" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
                    <path d="M45 8 C15 22, 45 38, 15 52 C45 66, 15 80, 45 86" stroke="#f472b6" strokeWidth="2.5" strokeLinecap="round" />
                    <line x1="20" y1="18" x2="40" y2="18" stroke="#34d399" strokeWidth="1.8" />
                    <line x1="20" y1="35" x2="40" y2="35" stroke="#fbbf24" strokeWidth="1.8" />
                    <line x1="20" y1="52" x2="40" y2="52" stroke="#34d399" strokeWidth="1.8" />
                    <line x1="20" y1="69" x2="40" y2="69" stroke="#fbbf24" strokeWidth="1.8" />
                    <text x="20" y="90" fill="#cbd5e1" fontSize="8" fontWeight="bold">DNA</text>
                  </svg>
                </div>
              </div>
            </div>

            {/* Interactive Deck Indicator Dots */}
            <div className="flex items-center gap-2 mt-4">
              {['Mathematics', 'Physics', 'Biology'].map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  aria-label={`Show ${label} card`}
                  onClick={() => setActiveCardIndex(idx)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${activeCardIndex === idx
                    ? 'w-6 bg-cyan-400 shadow-[0_0_8px_#22d3ee]'
                    : 'w-2 bg-white/20 hover:bg-white/40'
                    }`}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Section: "The Invisible Workflow" */}
        <section id="invisible-workflow" className="max-w-7xl mx-auto px-6 py-8">
          <h2 className="text-xl font-bold text-white mb-5">The Invisible Workflow</h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* 1. Upload Question & Voice */}
            <div className="rounded-2xl bg-[#090b10]/55 backdrop-blur-md border border-white/[0.08] p-5 shadow-[0_0_25px_rgba(0,0,0,0.3)] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between min-h-[190px]">
              <div className="flex items-center gap-2.5 text-sm font-bold text-white">
                <div className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
                  <Upload className="w-3.5 h-3.5" />
                </div>
                <span>1. Upload Question &amp; Voice</span>
              </div>

              <div className="mt-4 relative h-28 rounded-xl bg-[#06070b]/50 border border-white/[0.06] overflow-hidden flex items-center justify-center">
                <svg className="w-full h-full" viewBox="0 0 280 110" fill="none">
                  <path d="M0 80 Q 45 45, 90 80 T 180 80 T 280 75" stroke="#6366f1" strokeWidth="2" opacity="0.55" />
                  <path d="M0 90 Q 55 60, 110 90 T 220 90 T 280 85" stroke="#38bdf8" strokeWidth="1.5" opacity="0.35" />
                  <rect x="115" y="22" width="50" height="64" rx="6" fill="#131c3a" stroke="#818cf8" strokeWidth="1.5" />
                  <line x1="125" y1="36" x2="155" y2="36" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
                  <line x1="125" y1="46" x2="150" y2="46" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
                  <line x1="125" y1="56" x2="145" y2="56" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </div>
            </div>

            {/* 2. Word-Level Voice Resonance */}
            <div className="rounded-2xl bg-[#090b10]/55 backdrop-blur-md border border-white/[0.08] p-5 shadow-[0_0_25px_rgba(0,0,0,0.3)] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between min-h-[190px]">
              <div className="flex items-center gap-2.5 text-sm font-bold text-white">
                <div className="w-7 h-7 rounded-lg bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center text-cyan-300">
                  <Mic className="w-3.5 h-3.5" />
                </div>
                <span>2. Word-Level Voice Resonance</span>
              </div>

              <div className="mt-4 h-28 rounded-xl bg-[#06070b]/50 border border-white/[0.06] px-5 flex items-center justify-center gap-4">
                <Mic className="w-7 h-7 text-cyan-400 shrink-0" />
                <div className="flex items-center gap-1.5 h-16">
                  {[24, 48, 32, 60, 42, 64, 28, 52, 36, 56, 30, 44, 22].map((h, idx) => (
                    <div
                      key={idx}
                      className="w-1.5 rounded-full bg-gradient-to-t from-indigo-500 via-cyan-400 to-emerald-400"
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* 3. 60fps Video Export */}
            <div className="rounded-2xl bg-[#090b10]/55 backdrop-blur-md border border-white/[0.08] p-5 shadow-[0_0_25px_rgba(0,0,0,0.3)] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between min-h-[190px]">
              <div className="flex items-center gap-2.5 text-sm font-bold text-white">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
                  <Video className="w-3.5 h-3.5" />
                </div>
                <span>3. 60fps Video Export</span>
              </div>

              <div className="mt-4 relative h-28 rounded-xl bg-[#06070b]/50 border border-white/[0.06] p-3 flex flex-col justify-between overflow-hidden">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-400/70" />
                  <span className="w-2 h-2 rounded-full bg-amber-400/70" />
                  <span className="w-2 h-2 rounded-full bg-emerald-400/70" />
                </div>
                <div className="flex items-center justify-center">
                  <MousePointer2 className="w-5 h-5 text-white drop-shadow" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="h-1.5 flex-1 rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full w-3/4 bg-gradient-to-r from-indigo-500 to-emerald-400 rounded-full" />
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold whitespace-nowrap">
                    Exported in 1080p!
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Shared Footer */}
      <div className="relative z-10">
        <StudioFooter />
      </div>

      {/* CINEMA DEMO MODAL */}
      {showDemoModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setShowDemoModal(false); }}
        >
          <div className="w-full max-w-4xl flex flex-col gap-4 animate-in fade-in zoom-in-95 duration-200">

            {/* Modal Header */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="text-[11px] font-bold tracking-[0.14em] uppercase px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
                  LIVE SMARTBOARD SAMPLE
                </span>
                <h2 className="text-sm sm:text-base font-semibold text-white leading-snug">
                  Kinematics · Displacement &amp; Zero Velocity{' '}
                  <span className="text-cyan-300 font-mono">(s = 6t² − t³)</span>
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowDemoModal(false)}
                className="shrink-0 px-3 py-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.14] border border-white/15 text-slate-300 hover:text-white text-sm font-semibold transition-colors flex items-center gap-1.5"
              >
                <span className="text-xs">✕</span> Close
              </button>
            </div>

            {/* Video Player */}
            <div className="rounded-2xl overflow-hidden border border-white/15 bg-black shadow-[0_25px_70px_rgba(0,0,0,0.85)]">
              <video
                controls
                autoPlay
                playsInline
                className="w-full max-h-[72vh] object-contain bg-white"
              >
                <source src="/instant-demo.webm" type="video/webm" />
                <source src="/instant-demo.mp4" type="video/mp4" />
                Your browser does not support HTML5 video.
              </video>
            </div>

            {/* Footer Bar */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 px-1">
              <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
                Generated automatically from a static question photo + teacher voice note
              </p>
              <button
                type="button"
                onClick={() => { setShowDemoModal(false); onOpenDashboard?.(); }}
                className="shrink-0 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-[#050811] font-bold text-sm shadow-[0_0_20px_rgba(34,211,238,0.35)] hover:shadow-[0_0_28px_rgba(34,211,238,0.5)] transition-all"
              >
                Create Your Own Lesson →
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
