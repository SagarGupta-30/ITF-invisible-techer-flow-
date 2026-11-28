/**
 * Audio Engine for ITF
 * Plays real audio files (sample_audio.mp3 or user-uploaded audio) natively via HTML5 Audio.
 * Completely eliminates robotic browser TTS (speechSynthesis).
 * Exposes audio streams for synchronized video export.
 */

export class TeacherAudioEngine {
  constructor(options = {}) {
    this.audioElement = null;
    this.audioUrl = null;
    this.playbackRate = 1.0;
    this.volume = 1.0;
    this.onTimeUpdate = options.onTimeUpdate || (() => {});
    this.onLoadedMetadata = options.onLoadedMetadata || (() => {});
    this.onEnded = options.onEnded || (() => {});
    this.onError = options.onError || (() => {});
    this.isPlaying = false;
    this.hasAudio = false;
    this._audioContext = null;
    this._mediaDest = null;
    this._mediaSource = null;
  }

  setAudioSource(audioFileOrUrl, isDemo = false) {
    this.stop();

    let targetUrl = null;

    if (audioFileOrUrl instanceof File) {
      targetUrl = URL.createObjectURL(audioFileOrUrl);
    } else if (typeof audioFileOrUrl === 'string' && audioFileOrUrl.trim() !== '') {
      targetUrl = audioFileOrUrl;
    } else if (isDemo) {
      // Default demo audio file in public/
      targetUrl = '/sample_audio.mp3';
    }

    if (targetUrl) {
      this.audioUrl = targetUrl;
      this._initAudioElement(targetUrl);
    } else {
      this.audioUrl = null;
      this.hasAudio = false;
      if (this.audioElement) {
        this.audioElement.pause();
        this.audioElement = null;
      }
    }
  }

  _initAudioElement(url) {
    if (this.audioElement) {
      this.audioElement.pause();
      this.audioElement.src = '';
    }

    const audio = new Audio();
    audio.crossOrigin = 'anonymous'; // Important for Web Audio stream capture
    audio.preload = 'auto';
    audio.src = url;
    audio.playbackRate = this.playbackRate;
    audio.volume = this.volume;

    audio.addEventListener('loadedmetadata', () => {
      this.hasAudio = true;
      if (audio.duration && !isNaN(audio.duration) && audio.duration > 0) {
        this.onLoadedMetadata(audio.duration);
      }
    });

    audio.addEventListener('canplaythrough', () => {
      this.hasAudio = true;
    });

    audio.addEventListener('timeupdate', () => {
      if (this.isPlaying) {
        this.onTimeUpdate(audio.currentTime);
      }
    });

    audio.addEventListener('ended', () => {
      this.isPlaying = false;
      this.onEnded();
    });

    audio.addEventListener('error', (e) => {
      console.warn('Real audio file not found or failed to load:', url, e);
      this.hasAudio = false;
      this.onError(e);
    });

    this.audioElement = audio;
  }

  play(currentTime = 0) {
    this.isPlaying = true;
    if (this.audioElement && this.hasAudio) {
      try {
        if (Math.abs(this.audioElement.currentTime - currentTime) > 0.3) {
          this.audioElement.currentTime = currentTime;
        }
        this.audioElement.playbackRate = this.playbackRate;
        const playPromise = this.audioElement.play();
        if (playPromise !== undefined) {
          playPromise.catch((err) => {
            console.warn('Audio autoplay or playback prevented:', err);
          });
        }
      } catch (err) {
        console.warn('Audio playback error:', err);
      }
    }
  }

  pause() {
    this.isPlaying = false;
    if (this.audioElement) {
      try {
        this.audioElement.pause();
      } catch (e) {}
    }
  }

  stop() {
    this.isPlaying = false;
    if (this.audioElement) {
      try {
        this.audioElement.pause();
        this.audioElement.currentTime = 0;
      } catch (e) {}
    }
  }

  seek(time) {
    if (this.audioElement && this.hasAudio) {
      try {
        if (Math.abs(this.audioElement.currentTime - time) > 0.05) {
          this.audioElement.currentTime = time;
        }
      } catch (e) {}
    }
  }

  setPlaybackRate(rate) {
    this.playbackRate = rate;
    if (this.audioElement) {
      this.audioElement.playbackRate = rate;
    }
  }

  setVolume(vol) {
    this.volume = vol;
    if (this.audioElement) {
      this.audioElement.volume = vol;
    }
  }

  getAudioElement() {
    return this.audioElement;
  }

  /**
   * Retrieves active MediaStream containing the teacher's voice for synced video recording
   */
  getAudioStream() {
    if (!this.audioElement) return null;

    // 1. Try native captureStream
    if (typeof this.audioElement.captureStream === 'function') {
      try {
        const stream = this.audioElement.captureStream();
        if (stream && stream.getAudioTracks().length > 0) {
          return stream;
        }
      } catch (e) {
        console.warn('audioElement.captureStream() not permitted:', e);
      }
    }
    if (typeof this.audioElement.mozCaptureStream === 'function') {
      try {
        const stream = this.audioElement.mozCaptureStream();
        if (stream && stream.getAudioTracks().length > 0) return stream;
      } catch (e) {}
    }

    // 2. Web Audio API MediaElementAudioSourceNode
    try {
      if (!this._audioContext) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this._audioContext = new AudioCtx();
        this._mediaSource = this._audioContext.createMediaElementSource(this.audioElement);
        this._mediaDest = this._audioContext.createMediaStreamDestination();
        this._mediaSource.connect(this._mediaDest);
        this._mediaSource.connect(this._audioContext.destination);
      }
      return this._mediaDest.stream;
    } catch (e) {
      console.warn('Web Audio stream capture note:', e.message);
      return null;
    }
  }

  syncDemoSpeech() {}
}
