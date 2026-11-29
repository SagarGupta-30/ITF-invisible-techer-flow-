import React, { useState, useRef, useEffect } from 'react';
import { 
  Sparkles, 
  Upload, 
  FileImage, 
  FileAudio, 
  Play, 
  Pause, 
  ArrowRight, 
  CheckCircle2, 
  Zap, 
  Layers, 
  Compass, 
  SlidersHorizontal,
  X,
  Volume2,
  AlertCircle,
  LogOut,
  Home,
  LayoutDashboard,
  Clock,
  BookOpen
} from 'lucide-react';
import { API_BASE_URL } from '../config';

const SAMPLE_PRESETS = [
  {
    id: 'preset-kinematics',
    title: 'Kinematics Motion (s = 6t² - t³)',
    topic: 'Physics • 1D Motion',
    durationLabel: '00:55',
    isKinematicsDemo: true
  },
  {
    id: 'preset-triangle',
    title: 'Right Triangle Hypotenuse (a=5, b=6)',
    topic: 'Geometry • Pythagoras',
    durationLabel: '00:24',
    lesson: {
      _id: 'preset-triangle-lesson',
      title: 'Right Triangle Hypotenuse',
      topic: 'Geometry • Pythagoras',
      totalDuration: 24,
      duration: 24,
      isDefaultDemo: false,
      question: {
        title: 'Pythagorean Theorem',
        text: 'A right-angled triangle has legs a = 5 cm and b = 6 cm. Find the hypotenuse c to 1 decimal place.',
        equation: 'c² = a² + b²',
        subtext: 'Give your answer to 1 decimal place.',
        options: []
      },
      actions: [
        { id: 'tri-1', phase: 1, type: 'highlight', title: 'Highlight given legs', start: 0.5, end: 3.0, x: 160, y: 260, width: 520, height: 32, color: 'rgba(253, 224, 71, 0.42)' },
        { id: 'tri-2', phase: 2, type: 'diagram', shape: 'triangle', widthLabel: 'b = 6 cm', heightLabel: 'a = 5 cm', label: 'Right Triangle', start: 3.5, end: 7.0, x: 540, y: 175, width: 220, height: 120, color: '#2563EB' },
        { id: 'tri-3', phase: 3, type: 'write', title: 'Given values', start: 7.5, end: 10.5, x: 540, y: 310, text: 'Given: a = 5 cm, b = 6 cm', color: '#1E3A8A' },
        { id: 'tri-4', phase: 3, type: 'write', title: 'Pythagorean formula', start: 11.0, end: 14.0, x: 540, y: 380, text: 'c² = a² + b² = 5² + 6²', color: '#1E3A8A' },
        { id: 'tri-5', phase: 3, type: 'write', title: 'Evaluate sum', start: 14.5, end: 18.0, x: 540, y: 450, text: 'c² = 25 + 36 = 61', color: '#1E3A8A' },
        { id: 'tri-6', phase: 3, type: 'write', title: 'Final answer', start: 18.5, end: 22.0, x: 540, y: 520, text: 'c = √61 ≈ 7.8 cm', color: '#059669' },
        { id: 'tri-7', phase: 3, type: 'box', title: 'Box final answer', start: 22.0, end: 23.2, x: 530, y: 500, width: 240, height: 55, color: '#16A34A' }
      ]
    }
  },
  {
    id: 'preset-square',
    title: 'Square Area & Perimeter (side = 2 cm)',
    topic: 'Geometry • Mensuration',
    durationLabel: '00:22',
    lesson: {
      _id: 'preset-square-lesson',
      title: 'Square Area & Perimeter',
      topic: 'Geometry • Mensuration',
      totalDuration: 22,
      duration: 22,
      isDefaultDemo: false,
      question: {
        title: 'Square Mensuration',
        text: 'Find the Area & Perimeter of a square with side 2 cm.',
        equation: 'Area = side², Perimeter = 4 × side',
        subtext: '',
        options: []
      },
      actions: [
        { id: 'sq-1', phase: 1, type: 'highlight', title: 'Highlight side = 2 cm', start: 0.5, end: 2.8, x: 160, y: 260, width: 320, height: 32, color: 'rgba(253, 224, 71, 0.42)' },
        { id: 'sq-2', phase: 2, type: 'diagram', shape: 'rectangle', widthLabel: '2 cm', heightLabel: '2 cm', label: 'Square (2 cm × 2 cm)', start: 3.2, end: 6.8, x: 540, y: 175, width: 190, height: 120, color: '#2563EB' },
        { id: 'sq-3', phase: 3, type: 'write', title: 'Given side', start: 7.2, end: 10.0, x: 540, y: 310, text: 'Given: side = 2 cm', color: '#1E3A8A' },
        { id: 'sq-4', phase: 3, type: 'write', title: 'Compute Area', start: 10.5, end: 15.0, x: 540, y: 380, text: 'Area = side² = 2² = 4 cm²', color: '#1E3A8A' },
        { id: 'sq-5', phase: 3, type: 'write', title: 'Compute Perimeter', start: 15.5, end: 20.0, x: 540, y: 450, text: 'Perimeter = 4 × 2 = 8 cm', color: '#059669' },
        { id: 'sq-6', phase: 3, type: 'box', title: 'Box final answer', start: 20.0, end: 21.2, x: 530, y: 430, width: 290, height: 55, color: '#16A34A' }
      ]
    }
  }
];

export default function LandingPage({
  user,
  onLogout,
  onGoWelcomeHome,
  onLaunchDemo,
  onOpenPresetOrSaved,
  onGenerateWithFiles
}) {
  const [slideFile, setSlideFile] = useState(null);
  const [slidePreview, setSlidePreview] = useState(null);
  const [audioFile, setAudioFile] = useState(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState(null);
  const [audioDuration, setAudioDuration] = useState(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState(0);
  const [errorMessage, setErrorMessage] = useState(null);

  const isGuest =
    user?.provider?.toLowerCase() === 'guest' ||
    user?.id === 'usr-guest-reviewer' ||
    user?.id === 'guest';
  const [guestUses, setGuestUses] = useState(() => Number(localStorage.getItem('itf_guest_uses') || 0));
  const [showSignUpGate, setShowSignUpGate] = useState(false);
  const [recentLessons, setRecentLessons] = useState([]);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE_URL}/api/projects`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const list = Array.isArray(data.projects) ? data.projects : (Array.isArray(data.lessons) ? data.lessons : []);
        setRecentLessons(list.slice(0, 6));
      })
      .catch(() => {
        // Ignore offline/backend-down silently on dashboard
      });
    return () => {
      active = false;
    };
  }, []);

  const audioRef = useRef(null);
  const slideInputRef = useRef(null);
  const audioInputRef = useRef(null);

  // Helper to normalize any backend payload into a strictly typed, crash-proof lesson object
  const normalizeLesson = (raw, uploadedSlideFile, uploadedAudioFile, targetAudioDuration = null) => {
    const title = raw?.title || (uploadedSlideFile ? uploadedSlideFile.name.replace(/\.[^/.]+$/, "") : "Custom AI Lesson");
    const topic = raw?.topic || "Whiteboard Lesson";

    // 1. Instant Local Blob URL + data: URL Support
    // Whenever slideFile is provided by the user in the upload form, ALWAYS use URL.createObjectURL(slideFile) directly
    // (do NOT overwrite it with raw.imageUrl from Render!)
    // Otherwise, fallback to raw.imageDataUrl (base64 from MongoDB) or raw.imageUrl
    let imageUrl = '';
    if (uploadedSlideFile) {
      imageUrl = URL.createObjectURL(uploadedSlideFile);
    } else if (raw?.imageDataUrl && raw.imageDataUrl.startsWith('data:')) {
      imageUrl = raw.imageDataUrl;
    } else if (raw?.imageUrl) {
      imageUrl = (raw.imageUrl.startsWith('http') || raw.imageUrl.startsWith('blob:') || raw.imageUrl.startsWith('data:'))
        ? raw.imageUrl
        : `${API_BASE_URL}${raw.imageUrl.startsWith('/') ? '' : '/'}${raw.imageUrl}`;
    }

    // 2. Always prefer local Blob URL for active session audio
    let audioUrl = '';
    if (uploadedAudioFile) {
      audioUrl = URL.createObjectURL(uploadedAudioFile);
    } else if (raw?.audioUrl) {
      audioUrl = (raw.audioUrl.startsWith('http') || raw.audioUrl.startsWith('blob:'))
        ? raw.audioUrl
        : `${API_BASE_URL}${raw.audioUrl.startsWith('/') ? '' : '/'}${raw.audioUrl}`;
    }

    // Extract raw action array (handling actions, timeline, annotations)
    const rawActions = Array.isArray(raw?.actions) 
      ? raw.actions 
      : (Array.isArray(raw?.timeline) 
        ? raw.timeline 
        : (Array.isArray(raw?.annotations) ? raw.annotations : []));

    // Filter nulls & normalize every single action with safe numeric fallbacks
    let actions = rawActions.filter(Boolean).map((a, idx) => {
      const startVal = Number(a.start ?? a.startTime);
      const start = !isNaN(startVal) ? Math.max(0, startVal) : (idx * 3);
      const endVal = Number(a.end ?? a.endTime);
      const end = !isNaN(endVal) && endVal > start ? endVal : (start + 2.5);

      const type = a.type || 'write';
      const x = typeof a.x === 'number' && !isNaN(a.x) ? a.x : 550;
      const y = typeof a.y === 'number' && !isNaN(a.y) ? a.y : (250 + (idx % 6) * 60);
      const color = a.color || (type === 'highlight' ? 'rgba(253, 224, 71, 0.45)' : type === 'box' ? '#059669' : '#1E3A8A');

      return {
        ...a,
        id: a.id || `act-${idx}-${Date.now()}`,
        phase: Number(a.phase) || (start < 14 ? 1 : start < 22 ? 2 : 3),
        type,
        title: a.title || a.text || `Step ${idx + 1}`,
        text: a.text || a.title || '',
        start,
        startTime: start,
        end,
        endTime: end,
        x,
        y,
        width: Number(a.width) || (type === 'box' ? 250 : type === 'highlight' ? 300 : 400),
        height: Number(a.height) || (type === 'box' ? 65 : type === 'highlight' ? 40 : 40),
        color
      };
    });

    // Extract real audio duration if available
    const effectiveAudioDur = targetAudioDuration 
      || (audioDuration && audioDuration > 10 ? audioDuration : null) 
      || (Number(raw?.totalDuration || raw?.duration) > 60 ? Number(raw.totalDuration || raw.duration) : null);

    // Smart safety check: if real audioDuration is known (e.g., 406s for a 06:46 recording),
    // and highest end timestamp in actions is less than 35% of audioDuration,
    // proportionally scale start and end across 0 to audioDuration * 0.94!
    // BUT strictly bypass scaling if timestamps are already anchored to Whisper speech segments.
    const isWhisperAnchored = raw?.isWhisperAnchored || (typeof raw?.source === 'string' && raw.source.includes('whisper'));
    if (!isWhisperAnchored && effectiveAudioDur && effectiveAudioDur > 10 && actions.length > 0) {
      const maxEnd = Math.max(...actions.map(a => a.end || a.endTime || 0));
      if (maxEnd > 0 && maxEnd < effectiveAudioDur * 0.35) {
        console.log(`[normalizeLesson] Timestamps bunched to first ${maxEnd}s of a ${effectiveAudioDur}s audio. Scaling timestamps across 0..${Math.round(effectiveAudioDur * 0.94)}s...`);
        const scale = (effectiveAudioDur * 0.94) / maxEnd;
        actions = actions.map(a => {
          const s = Math.round(a.start * scale * 10) / 10;
          const e = Math.round(a.end * scale * 10) / 10;
          return {
            ...a,
            start: s,
            startTime: s,
            end: e,
            endTime: e,
            phase: s < effectiveAudioDur * 0.25 ? 1 : (s < effectiveAudioDur * 0.45 ? 2 : 3)
          };
        });
      }
    }

    const rawDuration = Number(raw?.duration || raw?.totalDuration);
    const maxEnd = actions.length > 0 ? Math.max(...actions.map(a => a.end || a.endTime || 0)) : 0;
    const duration = effectiveAudioDur 
      ? Math.round(effectiveAudioDur)
      : ((!isNaN(rawDuration) && rawDuration > 0) ? rawDuration : Math.max(30, Math.ceil(maxEnd + 2)));

    // Smart timeline guard: if all `write` steps start in the final 20% of the audio (bunched at the end),
    // smoothly distribute their `start` times evenly from duration * 0.30 to duration * 0.88
    const writeIndices = [];
    actions.forEach((a, idx) => {
      if (a.type === 'write') writeIndices.push(idx);
    });
    if (writeIndices.length >= 2 && duration > 10) {
      const minWriteStart = Math.min(...writeIndices.map(idx => actions[idx].start));
      if (minWriteStart >= duration * 0.80) {
        const startWindow = duration * 0.30;
        const endWindow = duration * 0.88;
        const stepCount = writeIndices.length;
        const gap = stepCount > 1 ? (endWindow - startWindow) / (stepCount - 1) : 0;
        const stepSpan = Math.max(1.8, Math.min(4.5, gap * 0.85 || 3.0));
        console.log(`[normalizeLesson] All ${stepCount} write steps bunched at end (>= ${minWriteStart}s of ${duration}s). Distributing across ${startWindow.toFixed(1)}s–${endWindow.toFixed(1)}s...`);
        writeIndices.forEach((actionIdx, orderIdx) => {
          const newStart = Math.round((startWindow + orderIdx * gap) * 10) / 10;
          const newEnd = Math.round(Math.min(duration * 0.94, newStart + stepSpan) * 10) / 10;
          actions[actionIdx] = {
            ...actions[actionIdx],
            start: newStart,
            startTime: newStart,
            end: newEnd,
            endTime: newEnd,
            phase: 3
          };
        });
      }
    }

    // Sequential voice-to-writing resonance guard: ensure write steps never collide (< 0.65s gap)
    // and clamp all timestamps cleanly within the audio duration
    let prevWriteStart = null;
    actions = actions.map((act) => {
      if (act.type !== 'write') {
        const clampedEnd = duration ? Math.min(duration, act.end) : act.end;
        const clampedStart = Math.min(act.start, Math.max(0, clampedEnd - 0.3));
        return { ...act, start: clampedStart, startTime: clampedStart, end: clampedEnd, endTime: clampedEnd };
      }
      let s = act.start;
      if (prevWriteStart !== null && s < prevWriteStart + 0.65) {
        s = Math.round((prevWriteStart + 0.65) * 100) / 100;
      }
      if (duration) {
        s = Math.min(s, Math.max(0, duration - 0.6));
      }
      let e = Math.max(s + 0.6, act.end);
      if (duration) {
        e = Math.min(e, duration);
      }
      s = Math.round(s * 100) / 100;
      e = Math.round(e * 100) / 100;
      prevWriteStart = s;
      return { ...act, start: s, startTime: s, end: e, endTime: e };
    });

    return {
      _id: raw?._id || raw?.contentHash || `lesson-${Date.now()}`,
      contentHash: raw?.contentHash,
      title,
      topic,
      imageUrl,
      audioUrl,
      imageDataUrl: raw?.imageDataUrl || (imageUrl.startsWith('data:') ? imageUrl : ''),
      source: raw?.source || 'ai-cascade',
      isWhisperAnchored: !!isWhisperAnchored,
      actions,
      annotations: actions,
      duration,
      totalDuration: duration,
      isDefaultDemo: false,
      question: raw?.question || {
        title,
        text: 'Custom Question Slide',
        equation: '',
        subtext: '',
        options: []
      }
    };
  };

  // Handle Question Slide Drop / Selection
  const handleSlideSelect = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file (.png, .jpg, .webp)');
      return;
    }
    setErrorMessage(null);
    setSlideFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setSlidePreview(e.target.result);
    reader.readAsDataURL(file);
  };

  // Handle Teacher Audio Drop / Selection
  const handleAudioSelect = (file) => {
    if (!file) return;
    setErrorMessage(null);
    setAudioFile(file);
    const url = URL.createObjectURL(file);
    setAudioPreviewUrl(url);
    setAudioPlaying(false);

    // Read real duration from audio file
    const tempAudio = new Audio();
    tempAudio.preload = 'metadata';
    tempAudio.src = url;
    tempAudio.onloadedmetadata = () => {
      if (tempAudio.duration && !isNaN(tempAudio.duration) && tempAudio.duration > 0) {
        setAudioDuration(tempAudio.duration);
      }
    };
  };

  const toggleAudioPlay = () => {
    if (!audioRef.current) return;
    if (audioPlaying) {
      audioRef.current.pause();
      setAudioPlaying(false);
    } else {
      audioRef.current.play();
      setAudioPlaying(true);
    }
  };

  // Handle AI Flow Generation
  const handleGenerate = async () => {
    setErrorMessage(null);

    if (isGuest && guestUses >= 1) {
      setShowSignUpGate(true);
      return;
    }

    if (!slideFile && !audioFile) {
      setErrorMessage('Please upload both a Question Image and a Teacher Audio explanation, or launch the instant demo.');
      return;
    }
    if (!slideFile) {
      setErrorMessage('Please upload a Question Image before generating.');
      return;
    }
    if (!audioFile) {
      setErrorMessage('Please upload a Teacher Audio explanation before generating.');
      return;
    }

    setIsGenerating(true);
    setGenerationStep(1); // "Reading slide layout..."

    // Step 1
    await new Promise((r) => setTimeout(r, 600));
    setGenerationStep(2); // "Syncing voice timestamps..."

    // Step 2
    await new Promise((r) => setTimeout(r, 700));
    setGenerationStep(3); // "Choreographing pen strokes..."

    // Step 3: Attempt backend call with automatic 1-time retry after 2s on cold start / 5xx / timeout
    try {
      const formData = new FormData();
      formData.append('image', slideFile);
      formData.append('slide', slideFile);
      formData.append('audio', audioFile);

      const attemptGenerate = async () => {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 120000);
        try {
          const response = await fetch(`${API_BASE_URL}/api/generate`, {
            method: 'POST',
            body: formData,
            signal: controller.signal,
          });
          clearTimeout(timeoutId);
          return response;
        } catch (fetchErr) {
          clearTimeout(timeoutId);
          throw fetchErr;
        }
      };

      let response = null;
      let lastErrorMsg = null;

      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          response = await attemptGenerate();
          if (response.ok) {
            break;
          }
          const errorData = await response.json().catch(() => null);
          lastErrorMsg = errorData?.error || errorData?.message || `Server returned error status ${response.status}`;

          // Retry once after 2 seconds on 5xx (e.g. Render cold start or Gemini rate limit / 503)
          if (attempt === 1 && response.status >= 500) {
            console.warn(`[LandingPage] Attempt 1 returned ${response.status}. Retrying in 2s...`);
            await new Promise((r) => setTimeout(r, 2000));
            continue;
          }
          throw new Error(lastErrorMsg);
        } catch (err) {
          const isAbort = err?.name === 'AbortError';
          lastErrorMsg = isAbort
            ? 'Request timed out — AI service busy, please click Generate Teacher Flow again.'
            : (err?.message || 'Backend server is not reachable.');

          if (attempt === 1 && (isAbort || !response || response.status >= 500)) {
            console.warn('[LandingPage] Attempt 1 failed/timed out. Retrying in 2s...', lastErrorMsg);
            await new Promise((r) => setTimeout(r, 2000));
            continue;
          }
          throw new Error(lastErrorMsg);
        }
      }

      if (!response || !response.ok) {
        throw new Error(lastErrorMsg || 'AI service busy — please click Generate Teacher Flow again');
      }

      const data = await response.json().catch(() => null);
      if (!data) {
        throw new Error('Server returned an empty or invalid response.');
      }

      const rawLesson = data.lesson || data.project || data;
      const normalizedLesson = normalizeLesson(rawLesson, slideFile, audioFile, audioDuration);

      if (isGuest) {
        const nextUses = guestUses + 1;
        localStorage.setItem('itf_guest_uses', String(nextUses));
        setGuestUses(nextUses);
      }

      setIsGenerating(false);
      onGenerateWithFiles({
        slideFile,
        slidePreview: normalizedLesson.imageUrl,
        audioFile,
        audioUrl: normalizedLesson.audioUrl,
        customLesson: normalizedLesson,
        isDemo: false
      });
      return;

    } catch (err) {
      console.error('Generation error:', err);
      setIsGenerating(false);
      setErrorMessage(err.message || 'Failed to generate teacher flow. Please check your files and try again.');
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col relative overflow-hidden">
      {/* Background ambient lighting effects */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[450px] bg-gradient-to-b from-indigo-600/15 via-indigo-900/10 to-transparent blur-3xl pointer-events-none -z-10" />
      <div className="absolute -top-32 right-10 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute top-80 -left-20 w-80 h-80 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* TOP NAVBAR */}
      <header className="w-full border-b border-slate-800/80 bg-[#0B1120]/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-18 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 p-0.5 shadow-lg shadow-indigo-500/20 flex items-center justify-center">
              <div className="w-full h-full bg-[#0B1120] rounded-[10px] flex items-center justify-center">
                <svg className="w-5 h-5 text-indigo-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 19l7-7 3 3-7 7-3-3z"/>
                  <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/>
                  <path d="M2 2l7.586 7.586"/>
                  <circle cx="11" cy="11" r="2"/>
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
            {onGoWelcomeHome && (
              <button
                type="button"
                onClick={onGoWelcomeHome}
                className="px-4 py-1.5 rounded-full text-xs font-semibold text-slate-400 hover:text-white transition-colors flex items-center gap-1.5"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Welcome Home</span>
              </button>
            )}
            <button
              type="button"
              className="px-4 py-1.5 rounded-full text-xs font-semibold bg-indigo-600 text-white shadow-sm flex items-center gap-1.5"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Work Dashboard</span>
            </button>
          </nav>

          {/* Right Navigation Controls */}
          <div className="flex items-center gap-3">
            {user && (
              <div className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-slate-900/90 border border-slate-700/80">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 to-sky-500 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {(user.name || 'E').charAt(0).toUpperCase()}
                </div>
                <span className="text-xs font-semibold text-slate-200 max-w-[150px] truncate">
                  Welcome, {user.name}
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  {user.provider || 'Email'}
                </span>
              </div>
            )}

            {/* Quick Demo Pill CTA */}
            <button
              onClick={onLaunchDemo}
              className="group flex items-center gap-2 px-4 py-2 rounded-full bg-slate-800/90 hover:bg-slate-750 border border-slate-700/80 text-sm font-semibold text-slate-200 hover:text-white transition-all shadow-sm hover:shadow-indigo-500/10 hover:border-indigo-500/40"
            >
              <Zap className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
              <span className="hidden md:inline">⚡ Watch Physics Demo</span>
              <span className="md:hidden">Demo</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
            </button>

            {onLogout && (
              <button
                onClick={onLogout}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-semibold text-rose-300 hover:text-rose-200 transition-all"
                title="Logout"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <main className="flex-1 max-w-6xl mx-auto px-6 pt-12 pb-20 flex flex-col items-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold mb-6 shadow-inner">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
          <span>✨ AI-Powered EdTech SmartBoard Engine</span>
        </div>

        {/* Headline */}
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-center tracking-tight text-white max-w-4xl leading-[1.15]">
          Turn Any Question & Voice Note Into a <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-sky-300 to-indigo-300">Live Whiteboard Lesson.</span>
        </h1>

        {/* Subtitle */}
        <p className="mt-5 text-base sm:text-lg text-slate-400 text-center max-w-2xl leading-relaxed">
          No video editing. No stylus required. Drop your static question image and audio explanation—ITF automatically syncs natural highlights, handwritten steps, and diagrams to your voice.
        </p>

        {/* INTERACTIVE INPUT CARD (Centerpiece Glassmorphic) */}
        <div className="mt-10 w-full bg-[#151E32]/90 backdrop-blur-xl border border-[#334155] rounded-2xl p-6 sm:p-8 shadow-2xl shadow-black/40 relative">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* DROPZONE 1: Question Slide */}
            <div className="flex flex-col">
              <label className="text-sm font-semibold text-slate-200 mb-2 flex items-center justify-between">
                <span>1. Upload Question Slide</span>
                <span className="text-xs text-slate-400 font-normal">PNG, JPG, WebP</span>
              </label>

              <div
                onClick={() => slideInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files?.[0]) handleSlideSelect(e.dataTransfer.files[0]);
                }}
                className={`flex-1 min-h-[190px] border-2 border-dashed rounded-xl p-5 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                  slidePreview 
                    ? 'border-indigo-500/50 bg-indigo-950/20' 
                    : 'border-slate-700 hover:border-indigo-500/60 bg-[#0F172A]/70 hover:bg-[#0F172A]'
                }`}
              >
                <input
                  ref={slideInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => handleSlideSelect(e.target.files?.[0])}
                />

                {slidePreview ? (
                  <div className="w-full flex items-center gap-4">
                    <img 
                      src={slidePreview} 
                      alt="Question preview" 
                      className="w-24 h-24 object-contain rounded-lg bg-white/5 border border-slate-700 shadow-md"
                    />
                    <div className="flex-1 text-left">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-white truncate max-w-[160px]">
                          {slideFile?.name || 'Question_Slide.png'}
                        </p>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSlideFile(null);
                            setSlidePreview(null);
                          }}
                          className="p-1 text-slate-400 hover:text-rose-400 rounded-md"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        {(slideFile?.size ? (slideFile.size / 1024).toFixed(1) + ' KB' : 'Ready for layout analysis')}
                      </p>
                      <span className="inline-flex items-center gap-1 mt-2 text-xs text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-medium">
                        <CheckCircle2 className="w-3 h-3" /> Slide Loaded
                      </span>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 mb-3 border border-slate-700">
                      <FileImage className="w-6 h-6 text-indigo-400" />
                    </div>
                    <p className="text-sm font-medium text-slate-200">
                      Drag & drop your question slide here
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      or click to browse from computer
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* DROPZONE 2: Teacher Audio */}
            <div className="flex flex-col">
              <label className="text-sm font-semibold text-slate-200 mb-2 flex items-center justify-between">
                <span>2. Upload Teacher Audio</span>
                <span className="text-xs text-slate-400 font-normal">MP3, WAV, M4A, MOV</span>
              </label>

              <div
                onClick={() => audioInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files?.[0]) handleAudioSelect(e.dataTransfer.files[0]);
                }}
                className={`flex-1 min-h-[190px] border-2 border-dashed rounded-xl p-5 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                  audioFile 
                    ? 'border-indigo-500/50 bg-indigo-950/20' 
                    : 'border-slate-700 hover:border-indigo-500/60 bg-[#0F172A]/70 hover:bg-[#0F172A]'
                }`}
              >
                <input
                  ref={audioInputRef}
                  type="file"
                  accept="audio/*,video/quicktime,video/mp4"
                  className="hidden"
                  onChange={(e) => handleAudioSelect(e.target.files?.[0])}
                />

                {audioFile ? (
                  <div className="w-full">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Volume2 className="w-4 h-4 text-indigo-400" />
                        <span className="text-sm font-semibold text-white truncate max-w-[180px]">
                          {audioFile.name}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setAudioFile(null);
                          setAudioPreviewUrl(null);
                          setAudioDuration(null);
                        }}
                        className="p-1 text-slate-400 hover:text-rose-400"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Interactive mini audio player */}
                    <div 
                      onClick={(e) => e.stopPropagation()} 
                      className="bg-slate-900/90 border border-slate-700 rounded-lg p-2.5 flex items-center gap-3"
                    >
                      <button
                        type="button"
                        onClick={toggleAudioPlay}
                        className="w-9 h-9 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center transition-transform hover:scale-105 shadow-md shadow-indigo-600/30"
                      >
                        {audioPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                      </button>
                      <div className="flex-1">
                        <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                          <span>Voice Note Preview</span>
                          <span>{audioDuration ? `${Math.floor(audioDuration / 60)}:${Math.floor(audioDuration % 60).toString().padStart(2, '0')}` : 'Ready'}</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                          <div className={`h-full bg-indigo-500 rounded-full ${audioPlaying ? 'w-2/3 animate-pulse' : 'w-1/3'}`} />
                        </div>
                      </div>
                      <audio
                        ref={audioRef}
                        src={audioPreviewUrl}
                        onLoadedMetadata={(e) => {
                          const dur = e.currentTarget.duration;
                          if (dur && !isNaN(dur) && dur > 0) {
                            setAudioDuration(dur);
                          }
                        }}
                        onEnded={() => setAudioPlaying(false)}
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 mb-3 border border-slate-700">
                      <FileAudio className="w-6 h-6 text-sky-400" />
                    </div>
                    <p className="text-sm font-medium text-slate-200">
                      Drag & drop your voice explanation
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      or click to upload audio recording
                    </p>
                  </>
                )}
              </div>
            </div>

          </div>

          {/* AI Progress Loader during generation */}
          {isGenerating && (
            <div className="mt-6 bg-[#0B1120] border border-indigo-500/30 rounded-xl p-5 text-center animate-in fade-in">
              <div className="inline-flex items-center gap-2 mb-3">
                <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                <span className="text-sm font-semibold text-indigo-300">
                  {generationStep === 1 && "1/3 Listening to teacher's voice timestamps..."}
                  {generationStep === 2 && '2/3 Reading question layout & handwriting...'}
                  {generationStep === 3 && '3/3 Syncing SmartBoard pen strokes...'}
                </span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-indigo-500 to-sky-400 h-full transition-all duration-700" 
                  style={{ width: `${(generationStep / 3) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Error Banner */}
          {errorMessage && (
            <div className="mt-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-3 text-rose-300 text-sm animate-in fade-in">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold text-rose-200">Unable to generate lesson</p>
                <p className="text-xs text-rose-300/80 mt-0.5">{errorMessage}</p>
              </div>
              <button 
                onClick={() => setErrorMessage(null)} 
                className="text-rose-400 hover:text-rose-200 p-1 rounded-md hover:bg-rose-500/10 transition-colors"
                title="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Guest Trial Status Pill / Notice Banner */}
          {isGuest && guestUses === 0 && (
            <div className="mt-5 flex justify-center">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Guest Trial: 1 Free Lesson Remaining</span>
              </span>
            </div>
          )}

          {isGuest && guestUses >= 1 && (
            <div className="mt-5 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs text-amber-200">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Free Guest Trial Completed — Sign up to create unlimited lessons.</span>
              </div>
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shrink-0 transition-colors"
                >
                  Sign Up Free →
                </button>
              )}
            </div>
          )}

          {/* Primary CTA Button */}
          <div className="mt-6">
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-indigo-600 hover:from-indigo-500 hover:to-indigo-500 text-white font-bold text-base tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 hover:shadow-indigo-500/50 transition-all transform active:scale-[0.99] disabled:opacity-60"
            >
              <Sparkles className="w-5 h-5 text-indigo-200" />
              <span>✨ Generate Teacher Flow</span>
              <ArrowRight className="w-5 h-5 ml-1" />
            </button>
          </div>

          {/* Quick Demo Divider */}
          <div className="mt-6 pt-6 border-t border-slate-800/80 flex flex-col items-center">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-widest mb-4">
              — or experience it instantly —
            </span>
            <button
              onClick={onLaunchDemo}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-slate-800/80 hover:bg-slate-750 border border-indigo-500/30 hover:border-indigo-400 text-sm font-semibold text-indigo-300 hover:text-white transition-all flex items-center justify-center gap-2.5 shadow-md shadow-black/20 group"
            >
              <Zap className="w-4 h-4 text-amber-400 group-hover:scale-125 transition-transform" />
              <span>⚡ Launch Live Physics Kinematics Demo (s = 6t² - t³)</span>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>

        </div>

        {/* QUICK-TEST SAMPLE LESSONS STRIP */}
        <section className="mt-10 w-full">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>Quick-Test Sample Lessons</span>
            </h2>
            <span className="text-xs text-slate-500">1-click instant SmartBoard previews</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {SAMPLE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  if (preset.isKinematicsDemo) {
                    onLaunchDemo?.();
                  } else if (preset.lesson) {
                    const normalized = normalizeLesson(preset.lesson, null, null, preset.lesson.totalDuration);
                    onOpenPresetOrSaved?.(normalized);
                  }
                }}
                className="text-left p-4 rounded-xl bg-[#151E32]/75 hover:bg-[#1A2540] border border-slate-800 hover:border-indigo-500/50 transition-all group flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-indigo-400 mb-0.5">{preset.topic}</div>
                  <div className="text-sm font-bold text-white truncate group-hover:text-indigo-200 transition-colors">
                    {preset.title}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{preset.durationLabel}</span>
                  </div>
                </div>
                <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center shrink-0 group-hover:bg-indigo-600 group-hover:text-white text-indigo-300 transition-colors">
                  <Play className="w-3.5 h-3.5 ml-0.5" />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* YOUR RECENT LESSONS */}
        {recentLessons.length > 0 && (
          <section className="mt-10 w-full">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-sky-400" />
                <span>Your Recent Lessons</span>
              </h2>
              <span className="text-xs text-slate-500">{recentLessons.length} saved</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {recentLessons.map((item) => (
                <button
                  key={item._id || item.contentHash || item.title}
                  type="button"
                  onClick={() => {
                    const normalized = normalizeLesson(item, null, null, item.totalDuration);
                    onOpenPresetOrSaved?.(normalized);
                  }}
                  className="text-left p-4 rounded-xl bg-[#151E32]/60 hover:bg-[#1A2540] border border-slate-800 hover:border-sky-500/40 transition-all group flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/25 truncate max-w-[160px]">
                      {item.topic || 'SmartBoard Lesson'}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400 shrink-0">
                      {Math.round(item.totalDuration || item.duration || 30)}s
                    </span>
                  </div>
                  <div className="text-sm font-bold text-white truncate group-hover:text-sky-200 transition-colors">
                    {item.title || 'Saved SmartBoard Lesson'}
                  </div>
                  <div className="text-xs text-slate-400 mt-2 flex items-center justify-between">
                    <span>{(item.actions || []).length} steps</span>
                    <span className="text-indigo-400 font-semibold group-hover:translate-x-0.5 transition-transform">
                      Open →
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* 3-COLUMN VALUE STRIP */}
        <div className="mt-16 w-full grid grid-cols-1 md:grid-cols-3 gap-6">
          
          <div className="bg-[#151E32]/50 border border-slate-800 rounded-xl p-6 hover:border-slate-700 transition-colors">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-4">
              <Layers className="w-5 h-5 text-indigo-400" />
            </div>
            <h3 className="text-base font-bold text-white mb-2">1. Spatial Slide Awareness</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Detects question boundary, equation formulas, and multiple-choice options. Reserves a dedicated right-hand solution canvas automatically.
            </p>
          </div>

          <div className="bg-[#151E32]/50 border border-slate-800 rounded-xl p-6 hover:border-slate-700 transition-colors">
            <div className="w-10 h-10 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center mb-4">
              <Compass className="w-5 h-5 text-sky-400" />
            </div>
            <h3 className="text-base font-bold text-white mb-2">2. Natural Stroke Choreography</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              60fps progressive teacher handwriting, highlighter sweeps, red underlines, and a fluid red laser pointer that guides student focus.
            </p>
          </div>

          <div className="bg-[#151E32]/50 border border-slate-800 rounded-xl p-6 hover:border-slate-700 transition-colors">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-4">
              <SlidersHorizontal className="w-5 h-5 text-emerald-400" />
            </div>
            <h3 className="text-base font-bold text-white mb-2">3. Human-in-the-Loop Polish</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Drag-and-drop stroke adjustments directly on canvas, fine-tune timing in the inspector drawer, and export crisp 1080p MP4/WebM video in 1 click.
            </p>
          </div>

        </div>

      </main>

      {/* FOOTER */}
      <footer className="w-full border-t border-slate-800/60 py-6 text-center text-xs text-slate-500">
        ITF (Invisible Teacher Flow) • AI-Powered EdTech SmartBoard Player & Output Studio
      </footer>

      {/* GUEST SIGN-UP GATE MODAL */}
      {showSignUpGate && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#151E32] border border-slate-700 rounded-2xl shadow-2xl p-6 sm:p-7 relative animate-in fade-in zoom-in-95 duration-150">
            <button
              type="button"
              onClick={() => setShowSignUpGate(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center mb-4">
              <Sparkles className="w-6 h-6 text-indigo-400" />
            </div>

            <h3 className="text-xl font-bold text-white mb-2">
              You&apos;ve Used Your 1 Free Guest Lesson
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed mb-6">
              Create a free ITF Educator Account with Google, Mobile OTP, or Email to continue generating synced SmartBoard lessons.
            </p>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowSignUpGate(false);
                  onLogout?.();
                }}
                className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-semibold text-sm shadow-lg shadow-indigo-600/30 transition-all flex items-center justify-center gap-2"
              >
                <span>Sign Up to Continue →</span>
              </button>
              <button
                type="button"
                onClick={() => setShowSignUpGate(false)}
                className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-semibold text-sm transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
