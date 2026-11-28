import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  ArrowLeft, 
  Download, 
  Sliders, 
  Layers, 
  Check, 
  AlertCircle, 
  Loader2, 
  Sparkles,
  Video,
  Activity
} from 'lucide-react';
import SmartCanvas from './SmartCanvas';
import PlaybackBar from './PlaybackBar';
import EditDrawer from './EditDrawer';
import { TeacherAudioEngine } from '../utils/audioPlayer';
import { exportLessonVideo } from '../utils/videoExporter';
import { renderAnnotation, calculateLaserPosition, drawLaserPointer, drawDefaultSlide, CANVAS_WIDTH, CANVAS_HEIGHT } from '../utils/canvasRenderer';
import { API_BASE_URL } from '../config';

export default function OutputStudio({
  lesson: initialLesson,
  audioFile,
  audioUrl,
  slidePreview,
  isDemo = false,
  onBackToInputs
}) {
  const [lesson, setLesson] = useState(() => ({
    ...initialLesson,
    annotations: initialLesson?.annotations || initialLesson?.actions || [],
    actions: initialLesson?.actions || initialLesson?.annotations || [],
    totalDuration: Number(initialLesson?.totalDuration || initialLesson?.duration) || 55
  }));
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [volume, setVolume] = useState(1.0);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedAnnotationId, setSelectedAnnotationId] = useState(null);

  // Sync lesson when initialLesson prop changes
  useEffect(() => {
    if (initialLesson) {
      setLesson({
        ...initialLesson,
        annotations: initialLesson.annotations || initialLesson.actions || [],
        actions: initialLesson.actions || initialLesson.annotations || [],
        totalDuration: Number(initialLesson.totalDuration || initialLesson.duration) || 55
      });
    }
  }, [initialLesson]);

  // Safe computed values
  const lessonTotalDuration = Number(lesson?.totalDuration || lesson?.duration) || 55;
  const lessonAnnotations = lesson?.annotations || lesson?.actions || [];

  // Video Export state
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState({
    percent: 0,
    statusText: 'Preparing video recording...'
  });

  const canvasRef = useRef(null);
  const audioEngineRef = useRef(null);
  const animationFrameRef = useRef(null);
  const lastTimeRef = useRef(performance.now());

  // Initialize Native HTML5 Audio Engine
  useEffect(() => {
    const engine = new TeacherAudioEngine({
      onTimeUpdate: (time) => {
        // Sync time with audio element
        setCurrentTime(time);
      },
      onLoadedMetadata: (dur) => {
        if (dur && !isNaN(dur) && dur > 10) {
          setLesson((prev) => {
            const currentActions = prev?.annotations || prev?.actions || [];
            const maxEnd = currentActions.length > 0 ? Math.max(...currentActions.map(a => a.end || a.endTime || 0)) : 0;
            // Scale if bunched in < 35% of total audio duration
            if (maxEnd > 0 && maxEnd < dur * 0.35) {
              console.log(`[OutputStudio] Timestamps bunched (${maxEnd}s vs ${dur}s). Scaling across 0..${Math.round(dur * 0.94)}s...`);
              const scale = (dur * 0.94) / maxEnd;
              const scaled = currentActions.map(a => {
                const s = Math.round((a.start || a.startTime || 0) * scale * 10) / 10;
                const e = Math.round((a.end || a.endTime || (s + 2.5)) * scale * 10) / 10;
                return {
                  ...a,
                  start: s,
                  startTime: s,
                  end: e,
                  endTime: e,
                  phase: s < dur * 0.25 ? 1 : (s < dur * 0.45 ? 2 : 3)
                };
              });
              return {
                ...prev,
                duration: Math.round(dur),
                totalDuration: Math.round(dur),
                actions: scaled,
                annotations: scaled
              };
            }
            return {
              ...prev,
              duration: Math.max(prev?.duration || 0, Math.round(dur)),
              totalDuration: Math.max(prev?.totalDuration || 0, Math.round(dur))
            };
          });
        }
      },
      onEnded: () => {
        setIsPlaying(false);
      },
      onError: (e) => {
        console.warn('Audio fallback to silent timeline progression:', e);
      }
    });

    const audioSource = audioFile || audioUrl || (isDemo ? '/sample_audio.mp3' : null);
    engine.setAudioSource(audioSource, isDemo);
    audioEngineRef.current = engine;

    return () => {
      engine.stop();
    };
  }, [audioFile, audioUrl, isDemo]);

  // Main 60fps Playback Loop (drives animation smoothly even if audio is missing/silent)
  useEffect(() => {
    const loop = (now) => {
      const delta = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;

      if (isPlaying) {
        // If real audio is playing, HTML5 audio timeupdate event updates currentTime.
        // If audio track is absent or silent fallback, animation loop advances currentTime:
        if (!audioEngineRef.current?.hasAudio) {
          setCurrentTime((prevTime) => {
            const nextTime = prevTime + delta * playbackRate;
            if (nextTime >= lessonTotalDuration) {
              setIsPlaying(false);
              return lessonTotalDuration;
            }
            return nextTime;
          });
        }
      }

      animationFrameRef.current = requestAnimationFrame(loop);
    };

    lastTimeRef.current = performance.now();
    animationFrameRef.current = requestAnimationFrame(loop);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, playbackRate, lessonTotalDuration]);

  // Handle Play/Pause Toggle
  const togglePlay = () => {
    if (isPlaying) {
      audioEngineRef.current?.pause();
      setIsPlaying(false);
    } else {
      if (currentTime >= lessonTotalDuration) {
        setCurrentTime(0);
        audioEngineRef.current?.seek(0);
      }
      audioEngineRef.current?.play(currentTime);
      setIsPlaying(true);
    }
  };

  // Handle Keyboard shortcuts (Space for Play/Pause)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        skipTime(-5);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        skipTime(5);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, currentTime]);

  // Seek time
  const seekTime = (time) => {
    const boundedTime = Math.max(0, Math.min(lessonTotalDuration, time));
    setCurrentTime(boundedTime);
    audioEngineRef.current?.seek(boundedTime);
  };

  // Scrub lifecycle handlers for smooth 60fps canvas dragging with zero audio resonance
  const wasPlayingBeforeScrubRef = useRef(false);

  const handleScrubStart = (time) => {
    wasPlayingBeforeScrubRef.current = isPlaying;
    if (isPlaying) {
      audioEngineRef.current?.pause();
      setIsPlaying(false);
    }
    const boundedTime = Math.max(0, Math.min(lessonTotalDuration, time));
    setCurrentTime(boundedTime);
  };

  const handleScrub = (time) => {
    const boundedTime = Math.max(0, Math.min(lessonTotalDuration, time));
    setCurrentTime(boundedTime);
  };

  const handleScrubEnd = (time) => {
    const boundedTime = Math.max(0, Math.min(lessonTotalDuration, time));
    setCurrentTime(boundedTime);
    audioEngineRef.current?.seek(boundedTime);
    if (wasPlayingBeforeScrubRef.current) {
      audioEngineRef.current?.play(boundedTime);
      setIsPlaying(true);
    }
  };

  // Skip relative time (+/- seconds)
  const skipTime = (delta) => {
    seekTime(currentTime + delta);
  };

  // Playback rate cycle
  const cyclePlaybackRate = () => {
    const rates = [0.75, 1.0, 1.25, 1.5];
    const currentIndex = rates.indexOf(playbackRate);
    const nextRate = rates[(currentIndex + 1) % rates.length];
    setPlaybackRate(nextRate);
    audioEngineRef.current?.setPlaybackRate(nextRate);
  };

  // Toggle Mute
  const toggleMute = () => {
    const newVol = volume > 0 ? 0 : 1;
    setVolume(newVol);
    audioEngineRef.current?.setVolume(newVol);
  };

  // Save updates to backend API (debounced / on demand)
  const persistLessonToBackend = useCallback((updatedLesson) => {
    const lessonId = updatedLesson?._id || updatedLesson?.contentHash;
    if (!lessonId) return;
    fetch(`${API_BASE_URL}/api/lessons/${lessonId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: updatedLesson.title,
        actions: updatedLesson.annotations || updatedLesson.actions || []
      })
    }).catch((err) => console.warn('Could not persist lesson edits to backend:', err));
  }, []);

  // Annotation Updates (Coordinates via Drag or Properties via Drawer)
  const handleUpdateAnnotationCoordinates = (id, coords) => {
    setLesson((prev) => {
      const currentAnnotations = prev?.annotations || prev?.actions || [];
      const updated = currentAnnotations.map((ann) =>
        ann.id === id ? { ...ann, ...coords } : ann
      );
      const nextLesson = {
        ...prev,
        annotations: updated,
        actions: updated
      };
      persistLessonToBackend(nextLesson);
      return nextLesson;
    });
  };

  // Visual selection & click-to-preview auto-seek
  const handleSelectStep = (stepId) => {
    setSelectedAnnotationId(stepId);
    if (!stepId) return;
    const currentAnnotations = lesson?.annotations || lesson?.actions || [];
    const step = currentAnnotations.find(a => a.id === stepId);
    if (step) {
      const start = typeof step.startTime === 'number' ? step.startTime : (Number(step.start) || 0);
      const end = typeof step.endTime === 'number' ? step.endTime : (Number(step.end) || (start + 2));
      const previewTime = Math.min(start + 1.2, end);
      seekTime(previewTime);
    }
  };

  const handleUpdateAnnotation = (id, updates) => {
    setLesson((prev) => {
      const currentAnnotations = prev?.annotations || prev?.actions || [];
      const updated = currentAnnotations.map((ann) =>
        ann.id === id ? { ...ann, ...updates } : ann
      );
      const nextLesson = {
        ...prev,
        annotations: updated,
        actions: updated
      };
      persistLessonToBackend(nextLesson);
      return nextLesson;
    });
  };

  const handleDeleteAnnotation = (id) => {
    setLesson((prev) => {
      const currentAnnotations = prev?.annotations || prev?.actions || [];
      const updated = currentAnnotations.filter((ann) => ann.id !== id);
      const nextLesson = {
        ...prev,
        annotations: updated,
        actions: updated
      };
      persistLessonToBackend(nextLesson);
      return nextLesson;
    });
    if (selectedAnnotationId === id) setSelectedAnnotationId(null);
  };

  const handleAddAnnotation = (type) => {
    const newId = `step-${Date.now()}`;
    const currSec = Math.round(currentTime * 10) / 10;
    let newAnn = {
      id: newId,
      type,
      start: currSec,
      startTime: currSec,
      end: Math.round((currSec + 3.5) * 10) / 10,
      endTime: Math.round((currSec + 3.5) * 10) / 10,
    };

    if (type === 'diagram_motion') {
      newAnn = {
        ...newAnn,
        phase: 2,
        title: 'Particle Motion Diagram',
        x: 1050,
        y: 270,
        width: 630,
        startLabel: 'Initial State',
        endLabel: 'Final State',
        motionLabel: 'Motion: s(t) ──▶',
        trackColor: '#64748B',
        particleColor: '#0284C7',
        arrowColor: '#D97706'
      };
    } else if (type === 'box') {
      newAnn = {
        ...newAnn,
        phase: 3,
        title: 'Final Answer Box',
        x: 1035,
        y: 642,
        width: 250,
        height: 64,
        lineWidth: 3.5,
        color: '#059669'
      };
    } else if (type === 'write') {
      newAnn = {
        ...newAnn,
        phase: 3,
        title: 'Derivation Step',
        text: 'New Equation / Note',
        x: 1040,
        y: 500,
        fontSize: 26,
        fontWeight: '700',
        fontFamily: 'Kalam',
        color: '#1E3A8A'
      };
    } else if (type === 'highlight') {
      newAnn = {
        ...newAnn,
        phase: 1,
        title: 'Question Highlight',
        x: 200,
        y: 350,
        width: 300,
        height: 40,
        color: 'rgba(250, 204, 21, 0.38)'
      };
    } else if (type === 'underline') {
      newAnn = {
        ...newAnn,
        phase: 1,
        title: 'Formula Underline',
        x: 200,
        y: 400,
        width: 300,
        height: 10,
        color: '#EF4444'
      };
    } else if (type === 'circle') {
      newAnn = {
        ...newAnn,
        phase: 3,
        title: 'Circle Option',
        x: 300,
        y: 600,
        xNorm: 300,
        yNorm: 600,
        radiusX: 70,
        radiusY: 35,
        color: '#16A34A',
        lineWidth: 4.5
      };
    }

    setLesson((prev) => {
      const currentAnnotations = prev?.annotations || prev?.actions || [];
      return {
        ...prev,
        annotations: [...currentAnnotations, newAnn],
        actions: [...currentAnnotations, newAnn]
      };
    });
    handleSelectStep(newId);
  };

  // Video Export Execution
  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    audioEngineRef.current?.pause();
    setIsPlaying(false);
    setIsExporting(true);
    setExportProgress({
      percent: 0,
      formattedCurrent: '00:00',
      formattedTotal: `${Math.floor(lessonTotalDuration / 60).toString().padStart(2, '0')}:${Math.floor(lessonTotalDuration % 60).toString().padStart(2, '0')}`,
      statusText: 'Initializing synced audio & video recorder...'
    });

    try {
      const audioStream = audioEngineRef.current?.getAudioStream();
      const audioElement = audioEngineRef.current?.getAudioElement();

      await exportLessonVideo({
        canvas,
        audioStream,
        audioElement,
        totalDuration: lessonTotalDuration,
        renderFrameAtTime: (time) => {
          setCurrentTime(time);
        },
        onProgress: (progressData) => {
          setExportProgress(progressData);
        },
        fileName: `${(lesson?.title || 'SmartBoard_Lesson').replace(/[^a-zA-Z0-9]/g, '_')}_ITF_Synced_Lesson.webm`
      });
    } catch (err) {
      alert(`Export error: ${err.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col justify-between selection:bg-indigo-500 selection:text-white">
      
      {/* MINIMAL TOP HEADER */}
      <header className="w-full border-b border-slate-800 bg-[#0B1120]/95 backdrop-blur-md px-6 h-16 flex items-center justify-between z-30">
        
        {/* Left: Back button + Live badge + Title */}
        <div className="flex items-center gap-4">
          <button
            onClick={onBackToInputs}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold border border-slate-700 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Inputs</span>
          </button>

          <div className="h-4 w-[1px] bg-slate-800 hidden sm:block" />

          <div className="flex items-center gap-2.5">
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-bold tracking-wider uppercase">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE LESSON
            </span>
            <h1 className="text-sm sm:text-base font-bold text-white tracking-tight">
              {lesson?.title || 'SmartBoard Lesson'}
            </h1>
            <span className="hidden md:inline-flex text-xs text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20">
              Physics Wallah Pedagogy
            </span>
          </div>
        </div>

        {/* Right: Resolution badge, Edit Steps toggle, Export button */}
        <div className="flex items-center gap-3">
          
          <div className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-md bg-slate-900 border border-slate-800 text-xs font-mono text-slate-400">
            1920 × 1080
          </div>

          <button
            onClick={() => setIsEditMode(!isEditMode)}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              isEditMode
                ? 'bg-indigo-600 border-indigo-500 text-white shadow-md shadow-indigo-600/30'
                : 'bg-slate-800/80 hover:bg-slate-700 border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>{isEditMode ? 'Close Inspector' : 'Edit Steps'}</span>
          </button>

          <button
            onClick={handleExportVideo}
            disabled={isExporting}
            className="flex items-center gap-2 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold border border-indigo-500/60 shadow-lg shadow-indigo-600/30 transition-all active:scale-95 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>⬇ Export Video</span>
          </button>

        </div>

      </header>

      {/* CENTERPIECE 16:9 SMARTBOARD CANVAS */}
      <main className="flex-1 flex flex-col justify-center items-center px-4 py-4 max-w-7xl mx-auto w-full">
        <SmartCanvas
          canvasRef={canvasRef}
          lesson={lesson}
          currentTime={currentTime}
          isEditMode={isEditMode}
          selectedAnnotationId={selectedAnnotationId}
          onSelectAnnotation={handleSelectStep}
          onUpdateAnnotationCoordinates={handleUpdateAnnotationCoordinates}
          backgroundImage={slidePreview}
        />

        {/* FLOATING BOTTOM PLAYBACK BAR */}
        <PlaybackBar
          currentTime={currentTime}
          totalDuration={lessonTotalDuration}
          isPlaying={isPlaying}
          playbackRate={playbackRate}
          volume={volume}
          annotations={lessonAnnotations}
          onTogglePlay={togglePlay}
          onSeek={seekTime}
          onScrubStart={handleScrubStart}
          onScrub={handleScrub}
          onScrubEnd={handleScrubEnd}
          onCyclePlaybackRate={cyclePlaybackRate}
          onToggleMute={toggleMute}
          onSkipTime={skipTime}
        />
      </main>

      {/* SLIDE-OVER INSPECTOR DRAWER */}
      <EditDrawer
        isOpen={isEditMode}
        onClose={() => setIsEditMode(false)}
        annotations={lessonAnnotations}
        currentTime={currentTime}
        selectedAnnotationId={selectedAnnotationId}
        onSelectAnnotation={handleSelectStep}
        onUpdateAnnotation={handleUpdateAnnotation}
        onDeleteAnnotation={handleDeleteAnnotation}
        onAddAnnotation={handleAddAnnotation}
        onSeek={seekTime}
      />

      {/* VIDEO EXPORT MODAL OVERLAY */}
      {isExporting && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-in fade-in">
          <div className="bg-[#151E32] border border-slate-700 rounded-2xl p-6 max-w-md w-full text-center shadow-2xl">
            <div className="w-14 h-14 rounded-full bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center mx-auto mb-4">
              <Video className="w-7 h-7 text-indigo-400 animate-pulse" />
            </div>
            
            <h3 className="text-lg font-bold text-white mb-1">
              🎬 Exporting Synced Lesson
            </h3>
            <p className="text-xs text-slate-400 mb-5">
              Recording 60fps canvas strokes, handwriting, diagram & teacher audio track synchronously...
            </p>

            <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden mb-3">
              <div 
                className="bg-gradient-to-r from-indigo-500 to-sky-400 h-full transition-all duration-150"
                style={{ width: `${exportProgress.percent || 0}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-slate-300 font-medium">
              <span className="font-mono text-indigo-300">
                {exportProgress.formattedCurrent || '00:00'} / {exportProgress.formattedTotal || '00:55'}
              </span>
              <span className="text-indigo-400 font-bold">{exportProgress.percent || 0}%</span>
            </div>

            <p className="mt-3 text-[11px] text-slate-400">
              Please wait until playback finishes. Your synchronized video will download automatically!
            </p>
          </div>
        </div>
      )}

    </div>
  );
}
