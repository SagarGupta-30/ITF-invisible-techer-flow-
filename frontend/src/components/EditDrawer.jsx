import React from 'react';
import { 
  X, 
  Trash2, 
  Clock, 
  Eye, 
  Type, 
  Highlighter, 
  Underline, 
  Circle, 
  MoveRight,
  GitCommit,
  Square,
  Activity,
  MapPin,
  Minus,
  Plus
} from 'lucide-react';

export default function EditDrawer({
  isOpen,
  onClose,
  annotations = [],
  currentTime = 0,
  selectedAnnotationId,
  onSelectAnnotation,
  onUpdateAnnotation,
  onDeleteAnnotation,
  onAddAnnotation,
  onSeek
}) {
  if (!isOpen) return null;

  // Type badge icon helper
  const getTypeIcon = (type) => {
    switch (type) {
      case 'diagram_motion':
        return <Activity className="w-3.5 h-3.5 text-amber-400" />;
      case 'box':
        return <Square className="w-3.5 h-3.5 text-emerald-400" />;
      case 'highlight':
        return <Highlighter className="w-3.5 h-3.5 text-yellow-400" />;
      case 'underline':
        return <Underline className="w-3.5 h-3.5 text-rose-400" />;
      case 'write':
        return <Type className="w-3.5 h-3.5 text-sky-400" />;
      case 'circle':
        return <Circle className="w-3.5 h-3.5 text-emerald-400" />;
      case 'arrow':
        return <MoveRight className="w-3.5 h-3.5 text-purple-400" />;
      case 'point':
        return <GitCommit className="w-3.5 h-3.5 text-cyan-400" />;
      default:
        return <Type className="w-3.5 h-3.5 text-slate-400" />;
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 w-[420px] max-w-[95vw] bg-[#0F172A]/95 backdrop-blur-2xl border-l border-slate-700/80 shadow-2xl z-50 flex flex-col animate-in slide-in-from-right duration-200">
      
      {/* Drawer Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <span>Whiteboard Inspector</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              {annotations.length} steps
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Click step to seek • Drag on canvas to place
          </p>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          title="Close Inspector"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Quick Add Step Bar */}
      <div className="px-3.5 py-2.5 border-b border-slate-800/80 bg-slate-900/70 flex items-center gap-1.5 overflow-x-auto text-xs scrollbar-none">
        <span className="text-[11px] font-bold text-indigo-400 uppercase tracking-wider shrink-0 mr-1">
          + Add:
        </span>
        <button
          onClick={() => onAddAnnotation('write')}
          className="px-2.5 py-1.5 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/40 text-indigo-200 font-semibold flex items-center gap-1 shrink-0 transition-all hover:scale-105 active:scale-95"
          title="Add handwritten formula / note step at current playhead"
        >
          <Type className="w-3.5 h-3.5" /> + Write
        </button>
        <button
          onClick={() => onAddAnnotation('highlight')}
          className="px-2.5 py-1.5 rounded-lg bg-yellow-500/20 hover:bg-yellow-500/40 border border-yellow-500/30 text-yellow-200 font-semibold flex items-center gap-1 shrink-0 transition-all hover:scale-105 active:scale-95"
          title="Add gold slide highlight at current playhead"
        >
          <Highlighter className="w-3.5 h-3.5" /> + Highlight
        </button>
        <button
          onClick={() => onAddAnnotation('circle')}
          className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/40 border border-emerald-500/30 text-emerald-200 font-semibold flex items-center gap-1 shrink-0 transition-all hover:scale-105 active:scale-95"
          title="Add green option circle at current playhead"
        >
          <Circle className="w-3.5 h-3.5" /> + Circle
        </button>
        <button
          onClick={() => onAddAnnotation('box')}
          className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/40 border border-emerald-500/30 text-emerald-200 font-semibold flex items-center gap-1 shrink-0 transition-all hover:scale-105 active:scale-95"
          title="Add emerald answer box at current playhead"
        >
          <Square className="w-3.5 h-3.5" /> + Box
        </button>
        <button
          onClick={() => onAddAnnotation('diagram_motion')}
          className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 text-amber-200 font-semibold flex items-center gap-1 shrink-0 transition-all hover:scale-105 active:scale-95"
          title="Add 1D motion diagram at current playhead"
        >
          <Activity className="w-3.5 h-3.5" /> + Diagram
        </button>
      </div>

      {/* Steps List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
        {(annotations || []).map((ann, idx) => {
          if (!ann) return null;
          const start = typeof ann.startTime === 'number' ? ann.startTime : (Number(ann.start) || 0);
          const end = typeof ann.endTime === 'number' ? ann.endTime : (Number(ann.end) || (start + 2.5));
          const isSelected = ann.id === selectedAnnotationId;
          const isActive = currentTime >= start && currentTime <= end;

          // Phase Tag
          const phaseText = ann.phase 
            ? `P${ann.phase}: ${ann.phase === 1 ? 'Question' : ann.phase === 2 ? 'Diagram' : 'Derivation'}` 
            : null;

          return (
            <div
              key={ann.id || `drawer-step-${idx}`}
              onClick={() => onSelectAnnotation(ann.id)}
              className={`rounded-xl border p-3.5 transition-all cursor-pointer ${
                isSelected
                  ? 'border-indigo-500 bg-indigo-950/40 ring-2 ring-indigo-500/50 shadow-lg shadow-indigo-950/40'
                  : isActive
                  ? 'border-sky-500/60 bg-sky-950/20'
                  : 'border-slate-800 hover:border-slate-700 bg-slate-900/40 hover:bg-slate-900/80'
              }`}
            >
              {/* Row 1: Step #, Type Badge, Phase, and Action icons */}
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-bold text-slate-500">#{idx + 1}</span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full bg-slate-800 text-slate-200 border border-slate-700">
                    {getTypeIcon(ann.type)}
                    {ann.type}
                  </span>
                  {phaseText && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      {phaseText}
                    </span>
                  )}
                  {isActive && (
                    <span className="text-[10px] font-bold text-sky-400 bg-sky-500/10 px-1.5 py-0.5 rounded animate-pulse">
                      ACTIVE
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSeek(start);
                    }}
                    className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-slate-800"
                    title="Jump playhead to start time"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteAnnotation(ann.id);
                    }}
                    className="p-1.5 text-slate-400 hover:text-rose-400 rounded hover:bg-rose-500/10"
                    title="Delete step"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Step Title / Text Editing */}
              <div className="mb-2.5" onClick={(e) => e.stopPropagation()}>
                {ann.type === 'write' ? (
                  <textarea
                    rows={2}
                    value={ann.text || ''}
                    onChange={(e) => onUpdateAnnotation(ann.id, { text: e.target.value })}
                    className="w-full bg-slate-950/80 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-handwriting text-base resize-none"
                    placeholder="Handwritten formula / explanation..."
                  />
                ) : ann.type === 'diagram_motion' ? (
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      value={ann.motionLabel || ''}
                      onChange={(e) => onUpdateAnnotation(ann.id, { motionLabel: e.target.value })}
                      className="w-full bg-slate-950/80 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-indigo-500"
                      placeholder="Trajectory label (e.g. Motion: s(t) ──▶)"
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        value={ann.startLabel || ''}
                        onChange={(e) => onUpdateAnnotation(ann.id, { startLabel: e.target.value })}
                        className="w-full bg-slate-950/80 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-300 focus:outline-none focus:border-indigo-500"
                        placeholder="Start (t=0, v=0)"
                      />
                      <input
                        type="text"
                        value={ann.endLabel || ''}
                        onChange={(e) => onUpdateAnnotation(ann.id, { endLabel: e.target.value })}
                        className="w-full bg-slate-950/80 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-300 focus:outline-none focus:border-indigo-500"
                        placeholder="End (t=?, v=0)"
                      />
                    </div>
                  </div>
                ) : (
                  <input
                    type="text"
                    value={ann.title || ''}
                    onChange={(e) => onUpdateAnnotation(ann.id, { title: e.target.value })}
                    className="w-full bg-slate-950/80 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                    placeholder="Step description..."
                  />
                )}
              </div>

              {/* Timing Controls with Nudge & One-Click Voice Sync */}
              <div className="space-y-1.5" onClick={(e) => e.stopPropagation()}>
                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400">
                  {/* Start Timestamp Control */}
                  <div className="flex items-center justify-between bg-slate-950/60 px-2 py-1 rounded-lg border border-slate-800">
                    <span className="font-semibold text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-500" /> Start:
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          const newStart = Math.max(0, Math.round((start - 0.5) * 10) / 10);
                          onUpdateAnnotation(ann.id, { start: newStart, startTime: newStart });
                        }}
                        className="w-5 h-5 flex items-center justify-center rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                        title="-0.5s"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="font-mono text-white px-1 text-xs">{start.toFixed(1)}s</span>
                      <button
                        onClick={() => {
                          const newStart = Math.round((start + 0.5) * 10) / 10;
                          const newEnd = Math.max(end, Math.round((newStart + 1.0) * 10) / 10);
                          onUpdateAnnotation(ann.id, { start: newStart, startTime: newStart, end: newEnd, endTime: newEnd });
                        }}
                        className="w-5 h-5 flex items-center justify-center rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                        title="+0.5s"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* End Timestamp Control */}
                  <div className="flex items-center justify-between bg-slate-950/60 px-2 py-1 rounded-lg border border-slate-800">
                    <span className="font-semibold text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-500" /> End:
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          const newEnd = Math.max(Math.round((start + 0.5) * 10) / 10, Math.round((end - 0.5) * 10) / 10);
                          onUpdateAnnotation(ann.id, { end: newEnd, endTime: newEnd });
                        }}
                        className="w-5 h-5 flex items-center justify-center rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                        title="-0.5s"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="font-mono text-white px-1 text-xs">{end.toFixed(1)}s</span>
                      <button
                        onClick={() => {
                          const newEnd = Math.round((end + 0.5) * 10) / 10;
                          onUpdateAnnotation(ann.id, { end: newEnd, endTime: newEnd });
                        }}
                        className="w-5 h-5 flex items-center justify-center rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                        title="+0.5s"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* One-Click Voice Sync to Playhead */}
                <button
                  onClick={() => {
                    const snapSec = Math.round(currentTime * 10) / 10;
                    const duration = Math.max(1.5, Math.round((end - start) * 10) / 10);
                    const newEnd = Math.round((snapSec + duration) * 10) / 10;
                    onUpdateAnnotation(ann.id, {
                      start: snapSec,
                      startTime: snapSec,
                      end: newEnd,
                      endTime: newEnd
                    });
                  }}
                  className="w-full py-1 px-2 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/25 text-indigo-300 hover:text-indigo-200 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  title="Snap this step's start to exactly where the audio playhead is paused"
                >
                  <MapPin className="w-3 h-3 text-indigo-400" />
                  <span>📍 Sync Start to Playhead ({currentTime.toFixed(1)}s)</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}
