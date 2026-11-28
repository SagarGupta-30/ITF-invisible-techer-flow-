import React, { useState, Component } from 'react';
import LandingPage from './components/LandingPage';
import OutputStudio from './components/OutputStudio';
import { physicsDemoLesson } from './data/physicsDemoData';
import { AlertTriangle, ArrowLeft } from 'lucide-react';

/**
 * Lightweight Error Boundary that catches any unforeseen rendering errors in OutputStudio
 * and displays an actionable recovery screen instead of a blank dark screen.
 */
class StudioErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Studio render error caught by ErrorBoundary:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#151E32] border border-rose-500/30 rounded-2xl p-6 text-center shadow-2xl">
            <div className="w-14 h-14 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-7 h-7 text-rose-400" />
            </div>
            <h2 className="text-lg font-bold text-white mb-2">SmartBoard Studio Error</h2>
            <p className="text-xs text-slate-400 mb-3">
              An unexpected error occurred while rendering the whiteboard lesson canvas:
            </p>
            <div className="text-xs text-rose-300 mb-5 bg-rose-950/40 p-3 rounded-lg border border-rose-900/50 text-left font-mono break-words max-h-32 overflow-y-auto">
              {this.state.error?.message || 'Unknown studio rendering error'}
            </div>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                this.props.onReset?.();
              }}
              className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>← Return to Upload</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [view, setView] = useState('landing'); // 'landing' | 'studio'
  const [currentLesson, setCurrentLesson] = useState(physicsDemoLesson);
  const [slidePreview, setSlidePreview] = useState(null);
  const [audioFile, setAudioFile] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [isDemo, setIsDemo] = useState(true);

  // Launch the Physics Kinematics Demo directly
  const handleLaunchDemo = () => {
    setCurrentLesson({ ...physicsDemoLesson, isDefaultDemo: true });
    setSlidePreview(null);
    setAudioFile(null);
    setAudioUrl(null);
    setIsDemo(true);
    setView('studio');
  };

  // Generate Flow with user uploaded files or fallback
  const handleGenerateWithFiles = ({ slideFile, slidePreview: preview, audioFile: audio, audioUrl: aUrl, customLesson, isDemo: demoFallback }) => {
    setSlidePreview(preview);
    setAudioFile(audio);
    setAudioUrl(aUrl);

    if (customLesson) {
      setCurrentLesson(customLesson);
      setIsDemo(false);
    } else if (preview) {
      // Build an adaptive lesson with user's slide image and smart annotations
      const customAdaptation = {
        ...physicsDemoLesson,
        title: slideFile ? slideFile.name.replace(/\.[^/.]+$/, "") : 'Custom Whiteboard Lesson',
        topic: 'Custom Question Slide',
        imageUrl: preview,
        isDefaultDemo: false,
        totalDuration: physicsDemoLesson.totalDuration || 55,
        actions: physicsDemoLesson.annotations || [],
        annotations: physicsDemoLesson.annotations || []
      };
      setCurrentLesson(customAdaptation);
      setIsDemo(Boolean(demoFallback || !audio));
    } else {
      setCurrentLesson(physicsDemoLesson);
      setIsDemo(true);
    }

    setView('studio');
  };

  const handleBackToInputs = () => {
    setView('landing');
  };

  return (
    <div className="w-full min-h-screen bg-[#0B1120] text-slate-100 font-sans selection:bg-indigo-500 selection:text-white">
      {view === 'landing' ? (
        <LandingPage
          onLaunchDemo={handleLaunchDemo}
          onGenerateWithFiles={handleGenerateWithFiles}
        />
      ) : (
        <StudioErrorBoundary onReset={handleBackToInputs}>
          <OutputStudio
            lesson={currentLesson}
            audioFile={audioFile}
            audioUrl={audioUrl}
            slidePreview={slidePreview}
            isDemo={isDemo}
            onBackToInputs={handleBackToInputs}
          />
        </StudioErrorBoundary>
      )}
    </div>
  );
}
