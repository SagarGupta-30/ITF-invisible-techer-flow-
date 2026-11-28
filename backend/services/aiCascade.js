import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { GoogleGenAI } from '@google/genai';
import { Groq } from 'groq-sdk';

/**
 * Extracts exact duration in seconds from an audio file using ffprobe
 */
function getAudioDurationInSeconds(audioPath) {
  try {
    const output = execSync(`ffprobe -i "${audioPath}" -show_entries format=duration -v quiet -of csv="p=0"`, {
      encoding: 'utf-8',
      timeout: 5000
    }).trim();
    const secs = parseFloat(output);
    if (!isNaN(secs) && secs > 0) return Math.round(secs);
  } catch (err) {
    console.warn('[AI Cascade] Could not detect exact audio duration via ffprobe:', err.message);
  }
  return null;
}

/**
 * 3-Phase Teaching Pedagogy System Prompt
 * Directs AI models to act like an expert Physics Wallah teacher
 * and emit spatially aware, collision-free normalized [0-1000] coordinates.
 */
const PEDAGOGY_SYSTEM_PROMPT = `
You are an empathetic, master Physics Wallah educator creating a live, synchronized digital SmartBoard lesson.
You will analyze:
1. The uploaded Question Slide Image (containing problem text, formulas, diagrams, and MCQ options).
2. The Teacher's Audio Explanation recording.

YOUR GOAL:
Generate a time-synced whiteboard action timeline choreographed strictly across our 3-Phase Teaching Pedagogy:

PHASE 1 — Understand the Question (Beginning of audio):
- As the teacher reads and breaks down the problem statement:
  - "highlight": Translucent vibrant gold (rgba(250, 204, 21, 0.38)) over key problem givens/clues.
  - "underline": Sketchy red pen (#EF4444) on core equations or formulas in the question.
  - "highlight": Over the target question (what we need to find).

PHASE 2 — Visualize with a Diagram First (Middle of audio):
- BEFORE writing any algebraic calculus, when the teacher describes the physical scenario:
  - Emit a "diagram_motion" action in the upper solution whitespace.
  - Format: { "id": "p2-diagram", "phase": 2, "type": "diagram_motion", "title": "Particle Motion Diagram", "start": <time>, "end": <time>, "x": 540, "y": 180, "width": 380, "height": 110, "startLabel": "t=0, v=0", "endLabel": "t=?, v=0", "color": "#0284C7" }

PHASE 3 — Step-by-Step Derivation & Final Answer (Latter half of audio):
- Emit each derivation step ("type": "write", color: "#1E3A8A", fontSize: 26) synced to the exact seconds the teacher speaks the math.
- Increment "y" by 65-75 units per line so steps never overlap!
- Frame the final answer with "type": "box" (color: "#16A34A").
- Connect to the correct option with "type": "arrow" (optional).
- Finish with "type": "circle" (color: "#16A34A") drawing an oval around the correct MCQ option on the left.

CRITICAL TIMELINE & DURATION RULES:
- Timestamps ("start", "end") MUST span the ENTIRE spoken duration of the audio from 0s to the final second of the recording!
- NEVER bunch or compress all whiteboard actions into the first 15-30 seconds if the teacher is explaining for 1, 3, or 6+ minutes!
- Phase 1 (Problem Breakdown): First 20-30% of the audio duration.
- Phase 2 (Diagram): Middle 20-40% of the audio duration.
- Phase 3 (Derivation & Final Answer): Remaining 40-100% of the audio duration, with the final answer box and option circle appearing in the final 5-10% of the explanation.
- "totalDuration" in the response MUST match the full duration of the audio in seconds.

CRITICAL COORDINATE & COLLISION RULES:
- When marking the Question Slide (Phase 1 highlights, underlines, and Phase 3 option circles): Coordinates MUST be normalized [0 to 1000] relative to the uploaded Question Slide Image itself!
  (0,0) is top-left of the image, (1000,1000) is bottom-right of the image. The SmartBoard canvas automatically maps these into the slide's position on screen.
- ACCURATE MCQ OPTION COORDINATES (MANDATORY):
  - When placing a "circle" on the correct MCQ option (e.g. (a), (b), (c), (d)):
  - Inspect the ENTIRE image height (y: 0..1000). The MCQ options ALWAYS sit in the LOWER HALF of the slide (y: 520..920) below the question problem statement!
  - NEVER place the option circle in the top half (y: 0..450) where the question text lives!
  - Typically: Option (A)/(B) are around y: 560..720, Option (C)/(D) around y: 720..900. Set radiusX: 55-85, radiusY: 28-42.
- When writing on the Solution Whiteboard (Phase 2 diagrams, Phase 3 math writing & answer boxes):
  These are placed in the Right Solution Area:
  - diagram_motion: x between 530 and 560, y between 180 and 240, width ~360-400.
  - write steps: x between 530 and 560, y starting around 300, incrementing y by 70-80 units per step.
  - final box: around the final mathematical result.
- Never collide or overlap lines!

OUTPUT SCHEMA:
Return ONLY valid JSON matching this schema:
{
  "title": "Concise Topic • Question Title",
  "topic": "Topic Name",
  "totalDuration": 55,
  "actions": [
    {
      "id": "step-1",
      "phase": 1,
      "type": "highlight" | "underline" | "write" | "diagram_motion" | "box" | "circle" | "arrow",
      "title": "Descriptive title",
      "start": 2.0,
      "end": 6.0,
      "x": 80,
      "y": 240,
      "width": 220,
      "height": 40,
      "color": "rgba(250, 204, 21, 0.38)",
      "text": "For write type only",
      "startLabel": "For diagram_motion only",
      "endLabel": "For diagram_motion only",
      "motionLabel": "For diagram_motion only"
    }
  ]
}
`;

/**
 * Normalizes action objects so both normalized [0-1000] and canvas native [1920x1080]
 * properties are available for the player and editor.
 * If actions are bunched into the first fraction of a long audio without Whisper, proportionally spreads them.
 */
function normalizeActions(rawActions = [], targetDuration = null, isWhisperAnchored = false) {
  let actions = rawActions.map((act, index) => {
    const startTime = typeof act.start === 'number' ? act.start : (act.startTime || index * 4);
    const endTime = typeof act.end === 'number' ? act.end : (act.endTime || startTime + 4);

    // If coordinates are already 0-1000
    const xNorm = act.xNorm ?? act.x ?? 100;
    const yNorm = act.yNorm ?? act.y ?? 200;
    const widthNorm = act.widthNorm ?? act.width ?? 300;
    const heightNorm = act.heightNorm ?? act.height ?? 40;

    // Canvas native 1920x1080 coordinates
    const isAlreadyCanvasScale = xNorm > 1000 || yNorm > 1000;
    const x = isAlreadyCanvasScale ? xNorm : Math.round((xNorm / 1000) * 1920);
    const y = isAlreadyCanvasScale ? yNorm : Math.round((yNorm / 1000) * 1080);
    const width = isAlreadyCanvasScale ? widthNorm : Math.round((widthNorm / 1000) * 1920);
    const height = isAlreadyCanvasScale ? heightNorm : Math.round((heightNorm / 1000) * 1080);

    return {
      ...act,
      id: act.id || `step-${index + 1}`,
      phase: act.phase || (startTime < 14 ? 1 : startTime < 22 ? 2 : 3),
      startTime,
      endTime,
      start: startTime,
      end: endTime,
      xNorm: isAlreadyCanvasScale ? Math.round((xNorm / 1920) * 1000) : xNorm,
      yNorm: isAlreadyCanvasScale ? Math.round((yNorm / 1080) * 1000) : yNorm,
      widthNorm: isAlreadyCanvasScale ? Math.round((widthNorm / 1920) * 1000) : widthNorm,
      heightNorm: isAlreadyCanvasScale ? Math.round((heightNorm / 1080) * 1000) : heightNorm,
      x,
      y,
      width,
      height
    };
  });

  // Only stretch timestamps if they were NOT anchored to Whisper and are severely bunched (< 35%)
  if (!isWhisperAnchored && targetDuration && targetDuration > 20 && actions.length > 0) {
    const maxEnd = Math.max(...actions.map(a => a.end || a.endTime || 0));
    if (maxEnd > 0 && maxEnd < targetDuration * 0.35) {
      console.log(`[AI Cascade] Actions bunched into first ${maxEnd}s of ${targetDuration}s audio. Scaling timestamps across 0..${Math.round(targetDuration * 0.94)}s...`);
      const scale = (targetDuration * 0.94) / maxEnd;
      actions = actions.map(act => {
        const s = Math.round(act.start * scale * 10) / 10;
        const e = Math.round(act.end * scale * 10) / 10;
        return {
          ...act,
          start: s,
          startTime: s,
          end: e,
          endTime: e,
          phase: s < targetDuration * 0.25 ? 1 : (s < targetDuration * 0.45 ? 2 : 3)
        };
      });
    }
  }

  return actions;
}

function getNormalizedMimeType(filePath, passedMime, fallback) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.mp3') return 'audio/mpeg';
  if (ext === '.wav') return 'audio/wav';
  if (ext === '.m4a') return 'audio/mp4';
  if (ext === '.ogg') return 'audio/ogg';
  if (ext === '.webm') return 'audio/webm';
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  if (passedMime && passedMime !== 'application/octet-stream') return passedMime;
  return fallback;
}

/**
 * Step A: Transcribes audio with exact sub-second word & segment timestamps using Groq Whisper Large V3 Turbo
 */
async function transcribeAudioWithWhisper(audioPath) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey.trim() === '') return null;

  try {
    const groq = new Groq({ apiKey });
    console.log('[AI Cascade] Step A: Transcribing audio with Groq Whisper Large V3 Turbo (word + segment granularities)...');
    const transcription = await groq.audio.transcriptions.create({
      file: fs.createReadStream(audioPath),
      model: 'whisper-large-v3-turbo',
      response_format: 'verbose_json',
      timestamp_granularities: ['word', 'segment']
    });

    const segments = (transcription.segments || []).map(s => ({
      start: Number(s.start),
      end: Number(s.end),
      text: (s.text || '').trim()
    }));

    const words = (transcription.words || []).map(w => ({
      word: (w.word || '').trim(),
      start: Number(w.start),
      end: Number(w.end)
    })).filter(w => w.word);

    let formattedTranscript = '';
    if (words.length > 0) {
      // High-precision phrase grouping: ~7 words per line with exact start and end timestamps
      const CHUNK_SIZE = 7;
      const phraseLines = [];
      for (let i = 0; i < words.length; i += CHUNK_SIZE) {
        const chunk = words.slice(i, i + CHUNK_SIZE);
        const chunkStart = chunk[0].start;
        const chunkEnd = chunk[chunk.length - 1].end;
        const phrase = chunk.map(w => w.word).join(' ');
        phraseLines.push(`[${chunkStart.toFixed(1)}s - ${chunkEnd.toFixed(1)}s]: "${phrase}"`);
      }
      formattedTranscript = phraseLines.join('\n');
    } else {
      formattedTranscript = segments
        .map(s => `[${s.start.toFixed(1)}s - ${s.end.toFixed(1)}s]: "${s.text}"`)
        .join('\n');
    }

    const totalAudioDuration = words.length > 0 
      ? Math.ceil(words[words.length - 1].end) 
      : (segments.length > 0 ? Math.ceil(segments[segments.length - 1].end) : null);

    console.log(`[AI Cascade] Step A Complete: Extracted ${words.length} words across ${segments.length} segments (Total: ${totalAudioDuration}s).`);
    return {
      segments,
      words,
      formattedTranscript,
      totalAudioDuration
    };
  } catch (err) {
    console.warn('[AI Cascade] Groq Whisper transcription failed, falling back to direct audio upload:', err.message);
    return null;
  }
}

/**
 * Step B: Gemini Multimodal Whiteboard Choreography
 * Combines Question Slide Image + Ground-Truth Whisper Timestamped Transcript
 */
async function callGemini(modelName, imagePath, imageMimeType, audioPath, audioMimeType, whisperData = null) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const ai = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
  const uploadedFiles = [];

  const finalImgMime = getNormalizedMimeType(imagePath, imageMimeType, 'image/png');
  const finalAudMime = getNormalizedMimeType(audioPath, audioMimeType, 'audio/mpeg');

  try {
    const audioDuration = whisperData?.totalAudioDuration || getAudioDurationInSeconds(audioPath) || 55;
    
    // Upload image file
    console.log(`[AI Cascade] Uploading image (${finalImgMime}) to Gemini (${modelName})...`);
    const imageUpload = await ai.files.upload({
      file: imagePath,
      config: { mimeType: finalImgMime }
    });
    uploadedFiles.push(imageUpload.name);

    let promptContents = [
      { fileData: { fileUri: imageUpload.uri, mimeType: finalImgMime } }
    ];

    if (whisperData && whisperData.formattedTranscript) {
      console.log(`[AI Cascade] Step B: Grounding ${modelName} with word-level Whisper speech timestamps...`);
      const whisperPrompt = `
GROUND-TRUTH WORD-LEVEL & PHRASE WHISPER TIMESTAMPS:
Below is the exact speech transcription with high-precision spoken timestamps extracted directly from the teacher's voice recording:

${whisperData.formattedTranscript}

CRITICAL INSTRUCTIONS:
1. WORD-LEVEL TIMESTAMP LOCK:
   - Every single action's "start" and "end" MUST lock to the EXACT SECOND the teacher actually speaks those specific words!
   - Do NOT trigger actions 10-15 seconds early! If the teacher says "let's find the fraction lost" at 38.2s, the write action MUST start at 38.2s.
2. ACCURATE MCQ OPTION COORDINATES (MANDATORY):
   - When circling the final answer option ("type": "circle"):
   - Inspect the ENTIRE image height (y: 0..1000). The MCQ options (a), (b), (c), (d) are located in the LOWER HALF of the slide (y: 520 to 920), strictly below the question statement.
   - NEVER place the circle in the top half (y: 0..450) where the question text lives!
   - Set radiusX: 55-85, radiusY: 28-42 so the green oval surrounds the option letter and value cleanly.
3. GRANULAR CONTINUOUS STEPS: Generate bite-sized steps (1 step per sentence or formula, max ~55 characters per "write" action) across the ENTIRE duration (${audioDuration}s). Never leave large dead gaps.
4. PEDAGOGY PHASES:
   - Phase 1 (Understand Question): Highlights on given conditions and red underlines on equations.
   - Phase 2 (Diagram): 1D motion diagram right when the teacher describes the physical motion.
   - Phase 3 (Derivation & Answer): Step-by-step calculus/algebra, final answer box, and option circle.
5. "totalDuration" MUST be ${audioDuration}.
`;
      promptContents.push(whisperPrompt);
      promptContents.push(PEDAGOGY_SYSTEM_PROMPT);
    } else {
      console.log(`[AI Cascade] Whisper unavailable. Uploading audio (${finalAudMime}) directly to Gemini (${modelName})...`);
      const audioUpload = await ai.files.upload({
        file: audioPath,
        config: { mimeType: finalAudMime }
      });
      uploadedFiles.push(audioUpload.name);

      const durationPrompt = `\nIMPORTANT AUDIO DURATION: The audio recording duration is ${audioDuration} seconds. Distribute actions across the entire duration up to ${Math.round(audioDuration * 0.95)}s.\nSet "totalDuration": ${audioDuration}.\n`;
      promptContents.push({ fileData: { fileUri: audioUpload.uri, mimeType: finalAudMime } });
      promptContents.push(durationPrompt);
      promptContents.push(PEDAGOGY_SYSTEM_PROMPT);
    }

    console.log(`[AI Cascade] Generating content with model: ${modelName}...`);
    const response = await ai.models.generateContent({
      model: modelName,
      contents: promptContents,
      config: {
        responseMimeType: "application/json",
        temperature: 0.15
      }
    });

    const text = response.text || response.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Empty response from Gemini');

    const parsed = JSON.parse(text);
    const targetDuration = audioDuration || parsed.totalDuration || 55;
    return {
      title: parsed.title || 'SmartBoard Lesson',
      topic: parsed.topic || 'Physics Whiteboard',
      totalDuration: targetDuration,
      actions: normalizeActions(parsed.actions || [], targetDuration, !!whisperData)
    };
  } finally {
    // Clean up uploaded files in Gemini storage
    for (const fileName of uploadedFiles) {
      ai.files.delete({ name: fileName }).catch((err) => {
        console.warn(`[AI Cascade] Failed to delete remote file ${fileName}:`, err.message);
      });
    }
  }
}

/**
 * Tier 3: Groq Cascade (Whisper Large V3 Turbo + LLaMA Vision)
 */
async function callGroq(imagePath, audioPath, whisperData = null) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    throw new Error('GROQ_API_KEY is not configured');
  }

  const groq = new Groq({ apiKey });

  let transcriptSegments = whisperData?.segments;
  let totalAudioDuration = whisperData?.totalAudioDuration;

  if (!transcriptSegments || transcriptSegments.length === 0) {
    console.log('[AI Cascade] Transcribing audio with Groq Whisper Large V3 Turbo...');
    const transcription = await groq.audio.transcriptions.create({
      file: fs.createReadStream(audioPath),
      model: 'whisper-large-v3-turbo',
      response_format: 'verbose_json',
      timestamp_granularities: ['word', 'segment']
    });

    transcriptSegments = (transcription.segments || []).map(s => ({
      start: Number(s.start),
      end: Number(s.end),
      text: (s.text || '').trim()
    }));
    totalAudioDuration = transcriptSegments.length > 0 
      ? Math.ceil(transcriptSegments[transcriptSegments.length - 1].end) 
      : null;
  }

  console.log(`[AI Cascade] Step B (Groq): Feeding ${transcriptSegments.length} timestamped speech segments to LLaMA 3.3 70B...`);

  const promptWithTranscription = `
${PEDAGOGY_SYSTEM_PROMPT}

GROUND-TRUTH WHISPER TIMESTAMPS:
Below is the exact speech transcription with ground-truth segment timestamps:
${JSON.stringify(transcriptSegments, null, 2)}

LOCK TIMESTAMPS:
Every action's "start" and "end" timestamp MUST match the spoken segments above.
`;

  let chatCompletion;
  try {
    chatCompletion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        {
          role: 'system',
          content: 'You are an expert Physics teacher and whiteboard choreographing engine. Always return strictly valid JSON matching the schema.'
        },
        {
          role: 'user',
          content: promptWithTranscription
        }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.2
    });
  } catch (groqChatErr) {
    console.warn('[AI Cascade] Groq LLaMA 3.3 70B error:', groqChatErr.message);
    throw groqChatErr;
  }

  const rawJson = chatCompletion.choices?.[0]?.message?.content;
  const parsed = JSON.parse(rawJson);

  const targetDuration = parsed.totalDuration || totalAudioDuration || 55;
  return {
    title: parsed.title || 'SmartBoard Lesson',
    topic: parsed.topic || 'Physics Problem',
    totalDuration: targetDuration,
    actions: normalizeActions(parsed.actions || [], targetDuration, true)
  };
}

/**
 * Tier 4: Graceful Offline Failsafe Timeline
 */
function getOfflineFailsafe(imagePath, audioPath = null) {
  const baseName = path.parse(imagePath).name;
  const audioDuration = audioPath ? getAudioDurationInSeconds(audioPath) : null;
  const targetDuration = audioDuration || 55;

  const rawActions = [
    // Phase 1: Understand Question (0s - 14s)
    {
      id: 'step-1-highlight',
      phase: 1,
      type: 'highlight',
      title: 'Highlight Initial Rest Condition',
      start: 2.5,
      end: 5.5,
      x: 250,
      y: 240,
      width: 190,
      height: 38,
      color: 'rgba(253, 224, 71, 0.45)'
    },
    {
      id: 'step-2-underline',
      phase: 1,
      type: 'underline',
      title: 'Underline Given Displacement Formula',
      start: 6.0,
      end: 9.5,
      x: 88,
      y: 375,
      width: 170,
      height: 10,
      color: '#EF4444'
    },
    {
      id: 'step-3-highlight',
      phase: 1,
      type: 'highlight',
      title: 'Highlight Target Question',
      start: 10.0,
      end: 13.5,
      x: 195,
      y: 440,
      width: 250,
      height: 38,
      color: 'rgba(253, 224, 71, 0.45)'
    },

    // Phase 2: Visualize with Diagram First (14s - 22s)
    {
      id: 'step-4-diagram',
      phase: 2,
      type: 'diagram_motion',
      title: 'Sketch 1D Motion Track & Endpoints',
      start: 14.5,
      end: 21.5,
      x: 545,
      y: 250,
      width: 330,
      height: 110,
      startLabel: 't = 0, v = 0 (Rest)',
      endLabel: 't = ?, v = 0 (Stops again)',
      motionLabel: 'Forward Motion s(t) ──▶',
      trackColor: '#64748B',
      particleColor: '#0284C7',
      arrowColor: '#D97706'
    },

    // Phase 3: Step-by-Step Derivation & Answer (22s - 55s)
    {
      id: 'step-5-write',
      phase: 3,
      type: 'write',
      title: 'Differentiate for Velocity: v = ds/dt',
      start: 22.5,
      end: 28.5,
      x: 545,
      y: 340,
      color: '#0284C7',
      text: 'v = ds/dt = d/dt (6t² - t³)'
    },
    {
      id: 'step-6-write',
      phase: 3,
      type: 'write',
      title: 'Evaluate Derivative Expression',
      start: 29.0,
      end: 34.5,
      x: 545,
      y: 410,
      color: '#1E3A8A',
      text: '⟹ v(t) = 12t - 3t²'
    },
    {
      id: 'step-7-write',
      phase: 3,
      type: 'write',
      title: 'Set Velocity Equal to Zero',
      start: 35.0,
      end: 40.5,
      x: 545,
      y: 480,
      color: '#475569',
      text: 'For zero velocity, set 12t - 3t² = 0'
    },
    {
      id: 'step-8-write',
      phase: 3,
      type: 'write',
      title: 'Factorize & Solve Roots',
      start: 41.0,
      end: 46.5,
      x: 545,
      y: 550,
      color: '#1E3A8A',
      text: '3t(4 - t) = 0  ⟹  t = 0  or  t = 4 s'
    },
    {
      id: 'step-9-write',
      phase: 3,
      type: 'write',
      title: 'Conclude Final Answer',
      start: 47.0,
      end: 49.5,
      x: 545,
      y: 625,
      color: '#059669',
      text: 'Ans:  t = 4 s  ✓'
    },
    {
      id: 'step-10-box',
      phase: 3,
      type: 'box',
      title: 'Box Answer (t = 4 s)',
      start: 49.5,
      end: 51.5,
      x: 535,
      y: 595,
      width: 135,
      height: 60,
      color: '#059669'
    },
    {
      id: 'step-11-circle',
      phase: 3,
      type: 'circle',
      title: 'Circle Option (B)',
      start: 52.0,
      end: 54.5,
      x: 275,
      y: 555,
      radiusX: 85,
      radiusY: 42,
      color: '#16A34A'
    }
  ];

  return {
    title: baseName ? `${baseName} • SmartBoard Lesson` : 'Kinematics • Question 04',
    topic: 'Physics Kinematics',
    totalDuration: targetDuration,
    actions: normalizeActions(rawActions, targetDuration)
  };
}

/**
 * MASTER CASCADE FUNCTION: Layer 2 of Zero-Limit Architecture
 * Tries Tier 1 (gemini-2.5-flash) -> Tier 2 (gemini-2.5-flash-lite) -> Tier 3 (Groq Whisper+LLaMA) -> Tier 4 (Offline)
 */
export async function generateTeacherFlow({ imagePath, imageMimeType, audioPath, audioMimeType }) {
  // Step A: Extract exact speech transcription & timestamps via Whisper if available
  let whisperData = null;
  if (process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim() !== '') {
    whisperData = await transcribeAudioWithWhisper(audioPath);
  }

  // -------------------------------------------------------------
  // TIER 1: Gemini 2.5 Flash (Primary Multimodal)
  // -------------------------------------------------------------
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== '') {
    try {
      console.log(`[AI Cascade] Attempting Tier 1: gemini-2.5-flash ${whisperData ? '(Whisper-Anchored)' : ''}...`);
      const result = await callGemini('gemini-2.5-flash', imagePath, imageMimeType, audioPath, audioMimeType, whisperData);
      return {
        ...result,
        source: whisperData ? 'gemini-2.5-flash-whisper' : 'gemini-2.5-flash',
        isWhisperAnchored: !!whisperData
      };
    } catch (tier1Err) {
      console.warn('[AI Cascade] Tier 1 (gemini-2.5-flash) failed:', tier1Err.message);

      // -----------------------------------------------------------
      // TIER 2: Gemini 2.5 Flash Lite (Separate Quota Fallback)
      // -----------------------------------------------------------
      try {
        console.log(`[AI Cascade] Attempting Tier 2: gemini-2.5-flash-lite ${whisperData ? '(Whisper-Anchored)' : ''}...`);
        const result = await callGemini('gemini-2.5-flash-lite', imagePath, imageMimeType, audioPath, audioMimeType, whisperData);
        return {
          ...result,
          source: whisperData ? 'gemini-2.5-flash-lite-whisper' : 'gemini-2.5-flash-lite',
          isWhisperAnchored: !!whisperData
        };
      } catch (tier2Err) {
        console.warn('[AI Cascade] Tier 2 (gemini-2.5-flash-lite) failed:', tier2Err.message);
      }
    }
  }

  // -------------------------------------------------------------
  // TIER 3: Groq Free Backup (Whisper Large V3 Turbo + LLaMA)
  // -------------------------------------------------------------
  if (process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim() !== '') {
    try {
      console.log('[AI Cascade] Attempting Tier 3: Groq (Whisper + LLaMA)...');
      const result = await callGroq(imagePath, audioPath, whisperData);
      return {
        ...result,
        source: 'groq-whisper-llama-fallback',
        isWhisperAnchored: true
      };
    } catch (tier3Err) {
      console.warn('[AI Cascade] Tier 3 (Groq) failed:', tier3Err.message);
    }
  }

  // -------------------------------------------------------------
  // TIER 4: Graceful Offline Failsafe (Zero-Crash Guarantee)
  // -------------------------------------------------------------
  console.log('[AI Cascade] Falling back to Tier 4: offline-fallback smart timeline...');
  const result = getOfflineFailsafe(imagePath, audioPath);
  return {
    ...result,
    source: 'offline-fallback',
    isWhisperAnchored: false
  };
}
