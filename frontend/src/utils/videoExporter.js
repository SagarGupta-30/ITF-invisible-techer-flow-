/**
 * Video Exporter for ITF (Invisible Teacher Flow)
 * Records 60fps SmartBoard canvas + Teacher Audio Stream synchronously
 * via canvas.captureStream() + MediaStreamAudioDestination + MediaRecorder
 */

export async function exportLessonVideo({
  canvas,
  audioStream = null,
  audioElement = null,
  totalDuration = 55,
  renderFrameAtTime,
  onProgress = () => {},
  fileName = 'ITF_SmartBoard_Lesson.webm'
}) {
  if (!canvas) throw new Error('Canvas element is required for export');

  if (typeof MediaRecorder === 'undefined') {
    throw new Error('MediaRecorder is not supported in this browser.');
  }

  // Find best supported mimeType with video + audio support
  const mimeTypes = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=h264,opus',
    'video/webm',
    'video/mp4'
  ];
  const selectedMime = mimeTypes.find(type => MediaRecorder.isTypeSupported(type)) || '';

  const fps = 30;
  const canvasStream = canvas.captureStream(fps);
  const combinedStream = new MediaStream();

  // 1. Add Canvas Video Track
  const videoTracks = canvasStream.getVideoTracks();
  if (videoTracks.length > 0) {
    combinedStream.addTrack(videoTracks[0]);
  }

  // 2. Add Teacher Audio Track
  let hasAudioTrack = false;

  if (audioStream) {
    const audioTracks = audioStream.getAudioTracks();
    if (audioTracks.length > 0) {
      combinedStream.addTrack(audioTracks[0]);
      hasAudioTrack = true;
    }
  }

  if (!hasAudioTrack && audioElement) {
    try {
      const stream = audioElement.captureStream ? audioElement.captureStream() : null;
      if (stream && stream.getAudioTracks().length > 0) {
        combinedStream.addTrack(stream.getAudioTracks()[0]);
        hasAudioTrack = true;
      }
    } catch (e) {
      console.warn('Audio captureStream failed:', e);
    }
  }

  // 3. Fallback: Provide silent Audio Track if no audio found to ensure valid A/V video container
  if (!hasAudioTrack) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioCtx();
      const dest = audioCtx.createMediaStreamDestination();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      gain.gain.value = 0.0001; // virtually silent
      osc.connect(gain);
      gain.connect(dest);
      osc.start();
      const track = dest.stream.getAudioTracks()[0];
      if (track) {
        combinedStream.addTrack(track);
      }
    } catch (e) {
      console.warn('Silent audio fallback error:', e);
    }
  }

  const options = selectedMime ? { mimeType: selectedMime, videoBitsPerSecond: 6000000 } : {};
  const mediaRecorder = new MediaRecorder(combinedStream, options);
  const recordedChunks = [];

  const formatTime = (secs) => {
    const s = Math.max(0, Math.floor(secs));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
  };

  return new Promise((resolve, reject) => {
    mediaRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        recordedChunks.push(event.data);
      }
    };

    mediaRecorder.onerror = (err) => {
      reject(err);
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: selectedMime || 'video/webm' });
      const url = URL.createObjectURL(blob);

      // Trigger instant automatic download
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 1500);

      resolve({ blob, url, fileName });
    };

    mediaRecorder.start(100);

    // If real audio element exists, play from start
    if (audioElement) {
      try {
        audioElement.currentTime = 0;
        audioElement.play().catch(() => {});
      } catch (e) {}
    }

    // High precision recording loop
    const totalFrames = Math.ceil(totalDuration * fps);
    let currentFrame = 0;
    const intervalTime = 1000 / fps;

    const interval = setInterval(() => {
      if (currentFrame >= totalFrames) {
        clearInterval(interval);
        if (audioElement) {
          try { audioElement.pause(); } catch (e) {}
        }
        setTimeout(() => {
          mediaRecorder.stop();
        }, 300);
        return;
      }

      const currentTime = (currentFrame / totalFrames) * totalDuration;
      renderFrameAtTime(currentTime);

      currentFrame++;
      const percent = Math.min(100, Math.round((currentFrame / totalFrames) * 100));
      onProgress({
        percent,
        currentTime,
        totalDuration,
        formattedCurrent: formatTime(currentTime),
        formattedTotal: formatTime(totalDuration),
        statusText: `Recording Synced Lesson... ${formatTime(currentTime)} / ${formatTime(totalDuration)}`
      });
    }, intervalTime);
  });
}
