import React, { useState } from 'react';
import LandingPage from './components/LandingPage';
import OutputStudio from './components/OutputStudio';
import { physicsDemoLesson } from './data/physicsDemoData';

export default function App() {
  const [view, setView] = useState('landing'); // 'landing' | 'studio'
  const [currentLesson, setCurrentLesson] = useState(physicsDemoLesson);
  const [slidePreview, setSlidePreview] = useState(null);
  const [audioFile, setAudioFile] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [isDemo, setIsDemo] = useState(true);

  // Launch the Physics Kinematics Demo directly
  const handleLaunchDemo = () => {
    setCurrentLesson(physicsDemoLesson);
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
        <OutputStudio
          lesson={currentLesson}
          audioFile={audioFile}
          audioUrl={audioUrl}
          slidePreview={slidePreview}
          isDemo={isDemo}
          onBackToInputs={handleBackToInputs}
        />
      )}
    </div>
  );
}
