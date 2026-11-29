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
    <div className="min-h-screen bg-[#0B1120] text-slate-100 flex items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-[#151E32]/90 backdrop-blur-2xl border border-slate-700/80 rounded-3xl p-8 text-center shadow-2xl shadow-black/50 relative z-10 animate-in fade-in zoom-in-95 duration-300">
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

        <p className="text-sm text-slate-400 mb-6">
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
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/40 text-indigo-300 hover:text-white text-xs font-semibold transition-all"
        >
          <span>Continue to Dashboard</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
