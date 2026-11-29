import React, { useState } from 'react';
import { X } from 'lucide-react';

const FOOTER_INFO = {
  about: {
    title: 'About ITF Studio',
    body: 'ITF (Invisible Teacher Flow) transforms static question slides and teacher voice notes into 60fps synchronized SmartBoard video lessons with word-level Whisper resonance and 1-click 1080p export.'
  },
  privacy: {
    title: 'Privacy Policies',
    body: 'Your uploaded question images, voice recordings, and generated lessons are processed securely for your studio session. We never sell educator data or share private classroom content with third parties.'
  },
  contact: {
    title: 'Contact Us',
    body: 'Need support, institutional licensing, or custom STEM templates? Reach our team at support@itfstudio.ai.'
  }
};

export default function StudioFooter() {
  const [activeInfo, setActiveInfo] = useState(null);

  return (
    <>
      <footer className="relative z-10 w-full border-t border-white/10 bg-[#060914]/85 backdrop-blur-md text-slate-300 mt-20">
        <div className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Column */}
          <div className="lg:col-span-4">
            <div className="text-[11px] font-bold tracking-[0.16em] uppercase text-cyan-400">
              AI SMARTBOARD ENGINE
            </div>
            <div className="text-lg font-bold text-white mt-1">
              Invisible Teacher Flow
            </div>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed max-w-sm">
              Synchronizes teacher voice explanations with 60fps handwritten SmartBoard diagrams and equations.
            </p>
          </div>

          {/* Center Column */}
          <div className="lg:col-span-4 flex flex-col items-start lg:items-center gap-2.5">
            <div className="px-4 py-1.5 rounded-full bg-[#0b1021]/85 border border-white/[0.12] text-[11px] font-semibold tracking-[0.12em] uppercase text-slate-200 flex items-center gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
              <span>NATURAL HANDWRITING &amp; DIAGRAMS</span>
            </div>
            <div className="px-4 py-1.5 rounded-full bg-[#0b1021]/85 border border-white/[0.12] text-[11px] font-semibold tracking-[0.12em] uppercase text-slate-200 flex items-center gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              <span>VOICE-SYNCED EXPLANATIONS</span>
            </div>
            <div className="px-4 py-1.5 rounded-full bg-[#0b1021]/85 border border-white/[0.12] text-[11px] font-semibold tracking-[0.12em] uppercase text-slate-200 flex items-center gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 shadow-[0_0_8px_#818cf8]" />
              <span>INSTANT HD LESSON EXPORT</span>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-4 lg:text-right">
            <div className="text-xs font-bold tracking-[0.12em] uppercase text-white">
              BUILT FOR EDUCATORS &amp; STUDENTS
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Turn Any Question &amp; Voice Into a Live Lesson
            </div>
            <div className="mt-3 flex flex-wrap lg:justify-end gap-4 text-xs text-slate-400">
              <button
                type="button"
                onClick={() => setActiveInfo('about')}
                className="hover:text-white transition-colors"
              >
                About ITF
              </button>
              <button
                type="button"
                onClick={() => setActiveInfo('privacy')}
                className="hover:text-white transition-colors"
              >
                Privacy Policies
              </button>
              <button
                type="button"
                onClick={() => setActiveInfo('contact')}
                className="hover:text-white transition-colors"
              >
                Contact Us
              </button>
              <span className="text-slate-500">© 2026 ITF Studio</span>
            </div>
          </div>
        </div>
      </footer>

      {activeInfo && FOOTER_INFO[activeInfo] && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0d1328] border border-white/15 p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-150">
            <button
              type="button"
              onClick={() => setActiveInfo(null)}
              className="absolute right-4 top-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-base font-bold text-white mb-2">{FOOTER_INFO[activeInfo].title}</h3>
            <p className="text-sm text-slate-300 leading-relaxed">{FOOTER_INFO[activeInfo].body}</p>
          </div>
        </div>
      )}
    </>
  );
}
