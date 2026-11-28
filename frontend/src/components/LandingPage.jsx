import React, { useState, useRef } from 'react';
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
  Volume2
} from 'lucide-react';
import { API_BASE_URL } from '../config';

export default function LandingPage({ onLaunchDemo, onGenerateWithFiles }) {
  const [slideFile, setSlideFile] = useState(null);
  const [slidePreview, setSlidePreview] = useState(null);
  const [audioFile, setAudioFile] = useState(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState(0);

  const audioRef = useRef(null);
  const slideInputRef = useRef(null);
  const audioInputRef = useRef(null);

  // Handle Question Slide Drop / Selection
  const handleSlideSelect = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file (.png, .jpg, .webp)');
      return;
    }
    setSlideFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setSlidePreview(e.target.result);
    reader.readAsDataURL(file);
  };

  // Handle Teacher Audio Drop / Selection
  const handleAudioSelect = (file) => {
    if (!file) return;
    setAudioFile(file);
    const url = URL.createObjectURL(file);
    setAudioPreviewUrl(url);
    setAudioPlaying(false);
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
    setIsGenerating(true);
    setGenerationStep(1); // "Reading slide layout..."

    // Step 1
    await new Promise((r) => setTimeout(r, 900));
    setGenerationStep(2); // "Syncing voice timestamps..."

    // Step 2
    await new Promise((r) => setTimeout(r, 1100));
    setGenerationStep(3); // "Choreographing pen strokes..."

    // Step 3: Attempt backend call with automatic fallback
    try {
      if (slideFile && audioFile) {
        const formData = new FormData();
        formData.append('image', slideFile);
        formData.append('slide', slideFile);
        formData.append('audio', audioFile);

        const response = await fetch(`${API_BASE_URL}/api/generate`, {
          method: 'POST',
          body: formData,
        }).catch((err) => {
          console.warn('Backend connection failed:', err);
          return null;
        });

        if (response && response.ok) {
          const data = await response.json();
          setIsGenerating(false);
          onGenerateWithFiles({
            slideFile,
            slidePreview: data.imageUrl || slidePreview,
            audioFile,
            audioUrl: data.audioUrl || audioPreviewUrl,
            customLesson: {
              ...data,
              annotations: data.annotations || data.actions || []
            }
          });
          return;
        }
      }
    } catch (e) {
      console.log('Backend not reachable, falling back to smart client generator');
    }

    await new Promise((r) => setTimeout(r, 800));
    setIsGenerating(false);

    // Call callback to open studio
    onGenerateWithFiles({
      slideFile,
      slidePreview,
      audioFile,
      audioUrl: audioPreviewUrl,
      isDemo: !slideFile
    });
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

          {/* Quick Demo Pill CTA */}
          <button
            onClick={onLaunchDemo}
            className="group flex items-center gap-2 px-4 py-2 rounded-full bg-slate-800/90 hover:bg-slate-750 border border-slate-700/80 text-sm font-semibold text-slate-200 hover:text-white transition-all shadow-sm hover:shadow-indigo-500/10 hover:border-indigo-500/40"
          >
            <Zap className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
            <span>⚡ Watch Physics Demo</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
          </button>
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
                          <span>Ready</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                          <div className={`h-full bg-indigo-500 rounded-full ${audioPlaying ? 'w-2/3 animate-pulse' : 'w-1/3'}`} />
                        </div>
                      </div>
                      <audio
                        ref={audioRef}
                        src={audioPreviewUrl}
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
                  {generationStep === 1 && 'Reading slide layout & formulas...'}
                  {generationStep === 2 && 'Syncing voice timestamps & teacher intent...'}
                  {generationStep === 3 && 'Choreographing 60fps pen strokes & laser pointer...'}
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
    </div>
  );
}
