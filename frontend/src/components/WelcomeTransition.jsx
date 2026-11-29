import React, { useEffect, useState } from 'react';
import { Sparkles, CheckCircle2, ArrowRight } from 'lucide-react';

export default function WelcomeTransition({ user, isNewUser = false, onComplete }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const durationMs = 1800;
    const start = performance.now();
    let rafId = null;

    const tick = (now) => {
      const elapsed = now - start;
      const pct = Math.min(100, (elapsed / durationMs) * 100);
      setProgress(pct);
      if (elapsed < durationMs) {
        rafId = requestAnimationFrame(tick);
      } else {
        onComplete?.();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [onComplete]);

  const displayName = user?.name || 'Educator';

  return (
    <div className="min-h-screen bg-[#070b18] text-slate-100 flex items-center justify-center p-6 relative overflow-hidden">
      {/* Animated virtual classroom GIF background */}
      <img
        src="/welcome-greet.gif"
        alt=""
        aria-hidden="true"
        className="fixed inset-0 w-full h-full object-contain md:object-cover object-center opacity-35 pointer-events-none select-none z-0"
      />
      {/* Dark navy readability scrim */}
      <div className="fixed inset-0 bg-gradient-to-br from-[#070b18]/75 via-[#0b1126]/68 to-[#070b18]/80 pointer-events-none z-[1]" />

      <div className="w-full max-w-md bg-[#0d1328]/88 backdrop-blur-xl border border-white/20 rounded-3xl p-8 text-center shadow-[0_25px_70px_rgba(0,0,0,0.75)] relative z-10 animate-in fade-in zoom-in-95 duration-300">
        {/* Animated Sparkle + Checkmark Badge */}
        <div className="relative w-20 h-20 mx-auto mb-6">
          <div className="absolute inset-0 rounded-full bg-emerald-500/20 animate-ping" />
          <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-emerald-500/25 to-indigo-500/25 border border-emerald-400/40 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <CheckCircle2 className="w-10 h-10 text-emerald-400" />
          </div>
          <Sparkles className="w-5 h-5 text-amber-400 absolute -top-1 -right-1 animate-pulse" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mb-2">
          {isNewUser ? `Welcome, ${displayName}!` : `Welcome back, ${displayName}!`}
        </h1>

        <p className="text-sm text-slate-300 mb-6">
          Preparing your AI SmartBoard Studio...
        </p>

        {/* Smooth 1.8s Progress Bar */}
        <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden mb-6 border border-slate-700/60">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 via-sky-400 to-emerald-400 transition-all duration-75"
            style={{ width: `${Math.round(progress)}%` }}
          />
        </div>

        <button
          type="button"
          onClick={onComplete}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600/90 hover:bg-indigo-500 border border-indigo-400/40 text-white text-xs font-semibold transition-all"
        >
          <span>Continue to Dashboard</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
