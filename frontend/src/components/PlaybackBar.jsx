import React, { useState, useRef, useEffect } from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  RotateCw, 
  Volume2, 
  VolumeX, 
  Activity,
  Layers
} from 'lucide-react';

export default function PlaybackBar({
  currentTime,
  totalDuration = 55,
  isPlaying,
  playbackRate = 1.0,
  volume = 1.0,
  annotations = [],
  onTogglePlay,
  onSeek,
  onScrubStart,
  onScrub,
  onScrubEnd,
  onCyclePlaybackRate,
  onToggleMute,
  onSkipTime
}) {
  const [hoveredDot, setHoveredDot] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const trackRef = useRef(null);

  // Format time mm:ss
  const formatTime = (secs) => {
    const s = Math.max(0, Math.floor(secs));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
  };

  const currentPercent = (currentTime / totalDuration) * 100;

  // Track scrubber dragging
  const getTimeFromEvent = (e) => {
    if (!trackRef.current) return 0;
    const rect = trackRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    return ratio * totalDuration;
  };

  const handleTrackMouseDown = (e) => {
    e.preventDefault();
    const time = getTimeFromEvent(e);
    setIsDragging(true);
    if (onScrubStart) {
      onScrubStart(time);
    } else {
      onSeek?.(time);
    }
  };

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e) => {
      const time = getTimeFromEvent(e);
      if (onScrub) {
        onScrub(time);
      } else {
        onSeek?.(time);
      }
    };

    const handleMouseUp = (e) => {
      setIsDragging(false);
      const time = getTimeFromEvent(e);
      if (onScrubEnd) {
        onScrubEnd(time);
      } else {
        onSeek?.(time);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, totalDuration, onScrub, onScrubEnd, onSeek]);

  // Determine current Teaching Phase dynamically based on totalDuration
  const p1End = totalDuration > 40 ? totalDuration * 0.25 : 14;
  const p2End = totalDuration > 40 ? totalDuration * 0.42 : 22;

  let currentPhase = {
    num: 1,
    name: '1. Understand Question',
    color: 'text-amber-400 bg-amber-500/10 border-amber-500/30'
  };
  if (currentTime >= p1End && currentTime < p2End) {
    currentPhase = {
      num: 2,
      name: '2. Visualize with Diagram',
      color: 'text-sky-400 bg-sky-500/10 border-sky-500/30'
    };
  } else if (currentTime >= p2End) {
    currentPhase = {
      num: 3,
      name: '3. Derivation & Answer',
      color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
    };
  }

  // Dot color helper based on stroke type
  const getDotColor = (type) => {
    switch (type) {
      case 'highlight':
        return '#FACC15'; // Yellow
      case 'underline':
        return '#EF4444'; // Red
      case 'diagram_motion':
        return '#F59E0B'; // Amber
      case 'write':
        return '#38BDF8'; // Blue
      case 'box':
        return '#10B981'; // Emerald
      case 'circle':
        return '#22C55E'; // Green
      case 'arrow':
        return '#A855F7'; // Purple
      default:
        return '#818CF8';
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto mt-4 px-4">
      {/* Floating Dark Pill Bar */}
      <div className="bg-[#151E32]/95 backdrop-blur-xl border border-slate-700/80 rounded-2xl px-5 py-3 shadow-2xl shadow-black/60 flex flex-col gap-2.5">
        
        {/* Scrubber Bar Row */}
        <div className="relative w-full group py-1 flex items-center">
          {/* Base track */}
          <div 
            ref={trackRef}
            onMouseDown={handleTrackMouseDown}
            className="w-full h-2 bg-slate-800 hover:h-3 rounded-full cursor-pointer relative overflow-visible transition-all duration-150"
          >
            {/* Filled progress bar */}
            <div 
              className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400 rounded-full relative"
              style={{ width: `${Math.min(100, currentPercent)}%` }}
            >
              {/* Scrubber knob */}
              <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-4 h-4 bg-white rounded-full shadow-md shadow-indigo-600/40 border-2 border-indigo-600 group-hover:scale-125 transition-transform" />
            </div>

            {/* Color-coded timestamp markers for annotations */}
            {(annotations || []).map((ann) => {
              if (!ann) return null;
              const start = typeof ann.startTime === 'number' ? ann.startTime : (Number(ann.start) || 0);
              const markerPercent = totalDuration > 0 ? (start / totalDuration) * 100 : 0;
              const isPast = currentTime >= start;
              const dotColor = getDotColor(ann.type);

              return (
                <div
                  key={ann.id || `marker-${start}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSeek(start);
                  }}
                  onMouseEnter={() => setHoveredDot(ann)}
                  onMouseLeave={() => setHoveredDot(null)}
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 cursor-pointer z-10 transition-transform hover:scale-150"
                  style={{ left: `${Math.min(100, Math.max(0, markerPercent))}%` }}
                >
                  <div 
                    className="w-2.5 h-2.5 rounded-full border border-slate-900 shadow-sm transition-opacity"
                    style={{ 
                      backgroundColor: dotColor,
                      opacity: isPast ? 1 : 0.7 
                    }}
                  />
                </div>
              );
            })}
          </div>

          {/* Hover Tooltip for annotation marker */}
          {hoveredDot && (
            <div 
              className="absolute -top-10 -translate-x-1/2 bg-slate-900 text-white text-[11px] font-medium px-2.5 py-1 rounded-md shadow-xl border border-slate-700 pointer-events-none z-30 whitespace-nowrap flex items-center gap-1.5"
              style={{ left: `${Math.min(100, Math.max(0, ((typeof hoveredDot.startTime === 'number' ? hoveredDot.startTime : (Number(hoveredDot.start) || 0)) / totalDuration) * 100))}%` }}
            >
              <span 
                className="w-2 h-2 rounded-full" 
                style={{ backgroundColor: getDotColor(hoveredDot.type) }} 
              />
              <span>{formatTime(hoveredDot.startTime)}</span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-200">{hoveredDot.title || hoveredDot.text || hoveredDot.type}</span>
            </div>
          )}
        </div>

        {/* Controls Row */}
        <div className="flex items-center justify-between">
          
          {/* Left: Playback controls + Timer + Active Pedagogy Phase */}
          <div className="flex items-center gap-3">
            {/* Play / Pause circular Indigo button */}
            <button
              onClick={onTogglePlay}
              className="w-10 h-10 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30 transition-transform active:scale-95"
              title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>

            {/* Skip -5s */}
            <button
              onClick={() => onSkipTime(-5)}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              title="Rewind 5s"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Skip +5s */}
            <button
              onClick={() => onSkipTime(5)}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              title="Forward 5s"
            >
              <RotateCw className="w-4 h-4" />
            </button>

            {/* Timer: 00:06 / 00:55 */}
            <div className="ml-1 font-mono text-sm font-semibold text-slate-300">
              <span className="text-white">{formatTime(currentTime)}</span>
              <span className="text-slate-500 mx-1">/</span>
              <span className="text-slate-400">{formatTime(totalDuration)}</span>
            </div>

            {/* Pedagogy Phase Pill */}
            <div className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${currentPhase.color}`}>
              <Layers className="w-3 h-3" />
              <span>{currentPhase.name}</span>
            </div>
          </div>

          {/* Right: Legend dots, Speed Cycler & Volume */}
          <div className="flex items-center gap-3 sm:gap-4">
            
            {/* Color Legend (compact) */}
            <div className="hidden lg:flex items-center gap-3 text-[11px] text-slate-400 border-r border-slate-800 pr-4">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-yellow-400" /> Highlight
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-500" /> Diagram
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-sky-400" /> Write
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> Box
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-green-500" /> Circle
              </span>
            </div>

            {/* Playback speed cycler: 0.75x, 1.0x, 1.25x, 1.5x */}
            <button
              onClick={onCyclePlaybackRate}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 hover:text-white transition-colors border border-slate-700"
              title="Cycle Speed"
            >
              {playbackRate}x
            </button>

            {/* Volume toggle */}
            <button
              onClick={onToggleMute}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              title={volume === 0 ? 'Unmute' : 'Mute'}
            >
              {volume === 0 ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
            </button>

          </div>

        </div>

      </div>
    </div>
  );
}
