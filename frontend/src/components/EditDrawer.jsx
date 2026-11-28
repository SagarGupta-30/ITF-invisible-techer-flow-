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
  Activity
} from 'lucide-react';

export default function EditDrawer({
  isOpen,
  onClose,
  annotations = [],
  currentTime,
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
    <div className="fixed inset-y-0 right-0 w-96 bg-[#0F172A]/95 backdrop-blur-2xl border-l border-slate-700/80 shadow-2xl z-50 flex flex-col animate-in slide-in-from-right duration-200">
      
      {/* Drawer Header */}
      <div className="p-5 border-b border-slate-800 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <span>Edit Pedagogy Steps</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              {annotations.length} steps
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Phase 1 (Understand) • Phase 2 (Diagram) • Phase 3 (Math)
          </p>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Quick Add Step Buttons */}
      <div className="px-4 py-3 border-b border-slate-800/80 bg-slate-900/60 flex items-center gap-1.5 overflow-x-auto text-xs">
        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider shrink-0 mr-1">
          + Add:
        </span>
        <button
          onClick={() => onAddAnnotation('diagram_motion')}
          className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 text-amber-200 font-medium flex items-center gap-1 shrink-0 transition-colors"
        >
          <Activity className="w-3 h-3" /> Diagram
        </button>
        <button
          onClick={() => onAddAnnotation('box')}
          className="px-2 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-200 font-medium flex items-center gap-1 shrink-0 transition-colors"
        >
          <Square className="w-3 h-3" /> Box
        </button>
        <button
          onClick={() => onAddAnnotation('write')}
          className="px-2 py-1 rounded bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/40 text-indigo-200 font-medium flex items-center gap-1 shrink-0 transition-colors"
        >
          <Type className="w-3 h-3" /> Text
        </button>
        <button
          onClick={() => onAddAnnotation('highlight')}
          className="px-2 py-1 rounded bg-yellow-500/20 hover:bg-yellow-500/40 border border-yellow-500/30 text-yellow-200 font-medium flex items-center gap-1 shrink-0 transition-colors"
        >
          <Highlighter className="w-3 h-3" /> Highlight
        </button>
        <button
          onClick={() => onAddAnnotation('circle')}
          className="px-2 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/40 border border-emerald-500/30 text-emerald-200 font-medium flex items-center gap-1 shrink-0 transition-colors"
        >
          <Circle className="w-3 h-3" /> Circle
        </button>
      </div>

      {/* Steps List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {(annotations || []).map((ann, idx) => {
          if (!ann) return null;
          const start = typeof ann.startTime === 'number' ? ann.startTime : (Number(ann.start) || 0);
          const end = typeof ann.endTime === 'number' ? ann.endTime : (Number(ann.end) || (start + 2));
          const isSelected = ann.id === selectedAnnotationId;
          const isActive = currentTime >= start && currentTime <= end;

          // Phase Tag
          const phaseText = ann.phase 
            ? `P${ann.phase}: ${ann.phase === 1 ? 'Question' : ann.phase === 2 ? 'Diagram' : 'Derivation'}` 
            : null;

          return (
            <div
              key={ann.id || `drawer-step-${idx}`}
              onClick={() => {
                onSelectAnnotation(ann.id);
                onSeek(start);
              }}
              className={`rounded-xl border p-3.5 transition-all cursor-pointer ${
                isSelected
                  ? 'border-indigo-500 bg-indigo-950/40 ring-1 ring-indigo-500/50 shadow-md'
                  : isActive
                  ? 'border-sky-500/60 bg-sky-950/20'
                  : 'border-slate-800 hover:border-slate-700 bg-slate-900/40 hover:bg-slate-900/80'
              }`}
            >
              {/* Row 1: Step #, Type Badge, Phase, and Actions */}
              <div className="flex items-center justify-between mb-2">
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
                    className="p-1 text-slate-400 hover:text-white"
                    title="Jump to time"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteAnnotation(ann.id);
                    }}
                    className="p-1 text-slate-400 hover:text-rose-400"
                    title="Delete step"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Step Title / Text edit */}
              <div className="mb-2">
                {ann.type === 'write' ? (
                  <input
                    type="text"
                    value={ann.text || ''}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => onUpdateAnnotation(ann.id, { text: e.target.value })}
                    className="w-full bg-slate-950/80 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-handwriting text-base"
                    placeholder="Handwritten text..."
                  />
                ) : (
                  <input
                    type="text"
                    value={ann.title || ''}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => onUpdateAnnotation(ann.id, { title: e.target.value })}
                    className="w-full bg-slate-950/80 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                    placeholder="Step description..."
                  />
                )}
              </div>

              {/* Row 2: Timing inputs (Start - End) */}
              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center gap-1.5 bg-slate-950/50 px-2 py-1 rounded border border-slate-800">
                  <Clock className="w-3 h-3 text-slate-500" />
                  <span>Start:</span>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={ann.startTime ?? ann.start ?? 0}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value) || 0;
                      onUpdateAnnotation(ann.id, { startTime: val, start: val });
                    }}
                    className="w-12 bg-transparent text-white font-mono focus:outline-none"
                  />
                  <span>s</span>
                </div>

                <div className="flex items-center gap-1.5 bg-slate-950/50 px-2 py-1 rounded border border-slate-800">
                  <Clock className="w-3 h-3 text-slate-500" />
                  <span>End:</span>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={ann.endTime ?? ann.end ?? 2}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value) || 0;
                      onUpdateAnnotation(ann.id, { endTime: val, end: val });
                    }}
                    className="w-12 bg-transparent text-white font-mono focus:outline-none"
                  />
                  <span>s</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}
