import React, { useState, useEffect, Component } from 'react';
import { API_BASE_URL } from './config';
import AuthPage from './components/AuthPage';
import WelcomeTransition from './components/WelcomeTransition';
import WelcomeHome from './components/WelcomeHome';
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
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('itf_current_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [showWelcome, setShowWelcome] = useState(false);
  const [isNewUser, setIsNewUser] = useState(false);
  const [view, setView] = useState('landing'); // 'welcome' | 'landing' | 'studio'
  const [currentLesson, setCurrentLesson] = useState(physicsDemoLesson);
  const [slidePreview, setSlidePreview] = useState(null);
  const [audioFile, setAudioFile] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [isDemo, setIsDemo] = useState(true);

  const handleAuthSuccess = (authenticatedUser, isNew = false) => {
    setUser(authenticatedUser);
    setIsNewUser(Boolean(isNew));
    setShowWelcome(true);
    setView('welcome');
  };

  const handleLogout = () => {
    try {
      if (user?.id) {
        localStorage.removeItem(`itf_recent_lessons_${user.id}`);
      }
      localStorage.removeItem('itf_token');
      localStorage.removeItem('itf_current_user');
      localStorage.removeItem('itf_recent_lessons');
    } catch {
      // ignore storage errors
    }
    setUser(null);
    setShowWelcome(false);
    setView('landing');
  };

  // Verify JWT session on reload
  useEffect(() => {
    const token = localStorage.getItem('itf_token');
    if (!token) return;
    fetch(`${API_BASE_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
          localStorage.setItem('itf_current_user', JSON.stringify(data.user));
        }
      })
      .catch(() => {
        localStorage.removeItem('itf_token');
        localStorage.removeItem('itf_current_user');
        localStorage.removeItem('itf_recent_lessons');
        setUser(null);
      });
  }, []);

  // Check URL query parameters for instant testing of long 06:46 lesson or direct studio
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('lesson') === 'long' || params.get('duration') === '406') {
      const targetDur = 406; // 06:46 in seconds
      const maxEnd = Math.max(...(physicsDemoLesson.annotations || []).map(a => a.endTime || a.end || 0));
      const scale = (targetDur * 0.94) / (maxEnd || 55);
      const scaledActions = (physicsDemoLesson.annotations || []).map(a => {
        const s = Math.round((a.startTime || a.start || 0) * scale * 10) / 10;
        const e = Math.round((a.endTime || a.end || (s + 2.5)) * scale * 10) / 10;
        return {
          ...a,
          start: s,
          startTime: s,
          end: e,
          endTime: e,
          phase: s < targetDur * 0.25 ? 1 : (s < targetDur * 0.42 ? 2 : 3)
        };
      });

      setCurrentLesson({
        ...physicsDemoLesson,
        title: 'Kinematics • 06:46 Masterclass',
        topic: '1D Motion In-Depth Analysis',
        totalDuration: targetDur,
        duration: targetDur,
        isDefaultDemo: true,
        annotations: scaledActions,
        actions: scaledActions
      });
      setIsDemo(false);
      setView('studio');
    }
  }, []);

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

  const handleOpenPresetOrSaved = (lessonObj) => {
    if (!lessonObj) return;
    setCurrentLesson(lessonObj);
    setSlidePreview(lessonObj.imageDataUrl || lessonObj.imageUrl || null);
    setAudioFile(null);
    setAudioUrl(lessonObj.audioUrl || null);
    setIsDemo(Boolean(lessonObj.isDefaultDemo));
    setView('studio');
  };

  return (
    <div className="w-full min-h-screen bg-[#0B1120] text-slate-100 font-sans selection:bg-indigo-500 selection:text-white">
      {!user ? (
        <AuthPage onAuthSuccess={handleAuthSuccess} />
      ) : showWelcome ? (
        <WelcomeTransition
          user={user}
          isNewUser={isNewUser}
          onComplete={() => setShowWelcome(false)}
        />
      ) : view === 'welcome' ? (
        <WelcomeHome
          user={user}
          isNewUser={isNewUser}
          onOpenDashboard={() => setView('landing')}
          onTryDemo={handleLaunchDemo}
          onLogout={handleLogout}
        />
      ) : view === 'landing' ? (
        <LandingPage
          user={user}
          onLogout={handleLogout}
          onGoWelcomeHome={() => setView('welcome')}
          onLaunchDemo={handleLaunchDemo}
          onOpenPresetOrSaved={handleOpenPresetOrSaved}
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
