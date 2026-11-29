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

PHASE 1 — Understand the Question (Beginning of audio, starting at ~0.5s):
- Map spoken sentences continuously from 0.5s onward so there is NEVER an 8–10 second silent gap on the board while the teacher is speaking.
- NON-STACKING LEFT MARKINGS (STRICT): Emit AT MOST 1 "highlight" (covering the key given value phrase, e.g., "side 2 cm") and AT MOST 1 "underline" (covering the target ask phrase, e.g., "Area & Perimeter") on distinct vertical rows—NEVER stack multiple highlights or underlines on the same coordinates!
- FULL-WIDTH PHRASE HIGHLIGHTING (STRICT): For handwritten/printed questions, estimate the FULL horizontal span (width: typically 220–420 in [0..1000] space, starting at the first letter of the phrase, NOT the left spiral binding/margin!) for "highlight" and "underline" so markings cover the full phrase.
- EXACT INK/TEXT PIXEL ALIGNMENT (Printed & Handwritten Images): Look carefully at the actual ink/text pixels in the image (whether printed or handwritten). Place "highlight" directly over the exact vertical band of the key phrase (never in empty margin space above the writing), and emit a natural "underline" directly beneath the given values at the exact second the teacher reads those numbers aloud.
- STRICT TEXT-ROW ALIGNMENT: Measure the exact vertical y and height (24–32 in [0..1000] image space) of that specific text/handwriting line—NEVER place a highlight or underline on empty whitespace!
- Use translucent yellow ("rgba(253, 224, 71, 0.42)") for "highlight" and sketchy red pen ("#DC2626") for "underline" on core equations/given values.

PHASE 2 — Visualize with a Shape-Aware Diagram First (Middle of audio):
- When the question involves a geometric shape or physical motion, emit a "diagram" action in the upper right solution whitespace:
  - Format: { "id": "p2-diagram", "phase": 2, "type": "diagram", "shape": "rectangle" | "triangle" | "circle" | "motion", "widthLabel": "4 cm", "heightLabel": "2 cm", "label": "Rectangle (4 cm × 2 cm)", "start": <time>, "end": <time>, "x": 540, "y": 175, "width": 240, "height": 115, "color": "#2563EB" }
  - NEVER emit "Motion: s(t)" or "motion" shape unless the question is actually about kinematics/motion!

PHASE 3 — Complete Multi-Part Derivations & Final Answer:
- Start writing the first solution step ("write") as soon as the teacher begins solving/calculating (typically around 25%–35% of the audio duration), and space each "write" action across the spoken segments where each step is spoken—NEVER bunch all "write" steps into the final 5 seconds!
- KEYWORD-ANCHORED TIMESTAMPS & STRICT UNIT ACCURACY:
  - Anchor each "write" step's "start" to the exact Whisper word timestamp where the teacher actually speaks the mathematical expression or value (e.g., "given side is 2", "area equals"), NOT earlier filler/introductory chatter, and keep consecutive steps evenly paced with zero pile-ups at the end!
  - ALWAYS preserve measurement units from the question and audio (e.g., cm, m, kg, s, cm², cm³) in Given, intermediate steps, and final boxed answers (e.g., "Given: side = 2 cm", "Area = side² = 2² = 4 cm²", "Perimeter = 4 × side = 4 × 2 = 8 cm").
- COMPLETE MULTI-PART SOLUTIONS: When a question asks for TWO quantities (e.g., "Find Area & Perimeter"), write BOTH complete derivations concisely with units so neither gets cut off:
  1. "Given: L = 4 cm, B = 2 cm"
  2. "Area = L × B = 4 × 2 = 8 cm²"
  3. "Perimeter = 2(L + B) = 2(4 + 2) = 12 cm"
  4. Final green "box" ("#16A34A") around the last answer step!
- Ensure ALL "write" + "box" steps finish cleanly at least 0.8s before the audio ends (totalDuration - 0.8)!
- Format right-panel "write" steps cleanly using standard textbook/teacher Unicode notation matching the teacher's voice (NEVER output raw LaTeX like \frac, \times, \sqrt — always use ½, ×, √, ², ₁, ₂):
  1. Write the given values clearly (e.g., "Given: b = 10, h = 20").
  2. Write the standard formula clearly (e.g., "Area = ½ × b × h").
  3. Show clean intermediate arithmetic so students can follow effortlessly (e.g., "Area = ½ × 10 × 20 = 5 × 20").
  4. Always include the COMPLETE final evaluated answer (e.g., "Area = 100" or "c = √61 ≈ 7.8") as the final "write" step and frame it with "type": "box" (color: "#16A34A") — NEVER cut off before the final evaluated value!
  5. HONOR QUESTION FORMATTING CONSTRAINTS: Read any formatting instructions printed on the slide (e.g., "Give your answer to 1 decimal place", "in terms of π", "in km/h") and ensure the final boxed answer strictly matches that format!
- Emit each derivation step ("type": "write", color: "#1E3A8A", fontSize: 26) synced to the exact seconds the teacher speaks the math.
- Increment "y" by 65-75 units per line so steps never overlap!
- Connect to the correct option with "type": "arrow" (optional).
- CONDITIONAL MCQ CIRCLING (STRICT): Inspect the uploaded question image first. ONLY emit a "circle" action (color: "#16A34A") if explicit multiple-choice options ((A)/(B)/(C)/(D) or a)/b)/c)/d) or 1)/2)/3)/4)) are visibly printed in the image! If the image is a subjective / worked-example problem with NO MCQ options, DO NOT emit any "circle" action—end cleanly with the final green "box" on the right panel!

CRITICAL TIMELINE & DURATION RULES:
- Timestamps ("start", "end") MUST span the ENTIRE spoken duration of the audio from 0s to the final second of the recording!
- NEVER bunch or compress all whiteboard actions into the first 15-30 seconds OR push all "write" steps into the final 5 seconds!
- Phase 1 (Problem Breakdown): First 20-30% of the audio duration.
- Phase 2 (Diagram): ~20-35% of the audio duration (if physical motion applies).
- Phase 3 (Derivation & Final Answer): Begin writing steps around 25-35% of the audio duration and space them evenly as each equation/substitution is spoken, with the final answer box and option circle appearing in the final 5-10% of the explanation.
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
 * Deterministic LaTeX-to-Unicode Math Cleaner
 * Ensures raw LaTeX (\frac, \times, \sqrt, etc.) never appears on the SmartBoard.
 */
export function cleanMathText(text = '') {
  if (!text) return '';
  let s = String(text);

  s = s.replace(/\$\$/g, '').replace(/\$/g, '');
  s = s.replace(/\\\[|\\\]|\\\(|\\\)/g, '');
  s = s.replace(/\\(?:text|mathrm|mathbf|mathit)\{([^}]*)\}/g, '$1');
  s = s.replace(/\\(?:left|right)([\[\]()|.])/g, '$1');

  s = s.replace(/\\frac\s*\{1\}\s*\{2\}/g, '½');
  s = s.replace(/\\frac\s*\{1\}\s*\{3\}/g, '⅓');
  s = s.replace(/\\frac\s*\{2\}\s*\{3\}/g, '⅔');
  s = s.replace(/\\frac\s*\{1\}\s*\{4\}/g, '¼');
  s = s.replace(/\\frac\s*\{3\}\s*\{4\}/g, '¾');
  s = s.replace(/\\frac\s*\{([^}]+)\}\s*\{([^}]+)\}/g, '($1/$2)');

  s = s.replace(/\\times/g, '×')
       .replace(/\\cdot/g, '·')
       .replace(/\\div/g, '÷')
       .replace(/\\pm/g, '±')
       .replace(/\\approx/g, '≈')
       .replace(/\\neq/g, '≠')
       .replace(/\\leq/g, '≤')
       .replace(/\\geq/g, '≥')
       .replace(/\\implies/g, '⟹')
       .replace(/\\rightarrow|\\to/g, '→');

  s = s.replace(/\\sqrt\s*\{(\d+)\}/g, '√$1');
  s = s.replace(/\\sqrt\s*\{([^}]+)\}/g, '√($1)');
  s = s.replace(/\\pi/g, 'π')
       .replace(/\\theta/g, 'θ')
       .replace(/\\alpha/g, 'α')
       .replace(/\\beta/g, 'β')
       .replace(/\\Delta/g, 'Δ')
       .replace(/\^\{\\circ\}|\\degree/g, '°');

  s = s.replace(/\^\{?2\}?/g, '²')
       .replace(/\^\{?3\}?/g, '³')
       .replace(/_\{?0\}?/g, '₀')
       .replace(/_\{?1\}?/g, '₁')
       .replace(/_\{?2\}?/g, '₂')
       .replace(/_\{?3\}?/g, '₃');

  s = s.replace(/\\/g, '');
  return s.replace(/\s{2,}/g, ' ').trim();
}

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
      title: act.title ? cleanMathText(act.title) : act.title,
      text: act.text !== undefined ? cleanMathText(act.text) : act.text,
      label: act.label ? cleanMathText(act.label) : act.label,
      widthLabel: act.widthLabel ? cleanMathText(act.widthLabel) : act.widthLabel,
      heightLabel: act.heightLabel ? cleanMathText(act.heightLabel) : act.heightLabel,
      startLabel: act.startLabel ? cleanMathText(act.startLabel) : act.startLabel,
      endLabel: act.endLabel ? cleanMathText(act.endLabel) : act.endLabel,
      motionLabel: act.motionLabel ? cleanMathText(act.motionLabel) : act.motionLabel,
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

  // Enforce sequential voice-to-writing resonance guard on `write` steps:
  // Keep each `write` step anchored while ensuring minimum 0.65s sequential gap and finishing >= 0.8s before audio end
  const maxSafeEnd = targetDuration ? Math.max(1.5, targetDuration - 0.8) : null;
  let prevWriteStart = null;
  actions = actions.map((act) => {
    if (act.type !== 'write') {
      const clampedEnd = maxSafeEnd ? Math.min(maxSafeEnd, act.end) : act.end;
      const clampedStart = Math.min(act.start, Math.max(0, clampedEnd - 0.3));
      return { ...act, start: clampedStart, startTime: clampedStart, end: clampedEnd, endTime: clampedEnd };
    }

    let s = act.start;
    if (prevWriteStart !== null && s < prevWriteStart + 0.65) {
      s = Math.round((prevWriteStart + 0.65) * 100) / 100;
    }
    if (maxSafeEnd) {
      s = Math.min(s, Math.max(0, maxSafeEnd - 0.6));
    }
    let e = Math.max(s + 0.6, act.end);
    if (maxSafeEnd) {
      e = Math.min(e, maxSafeEnd);
    }
    s = Math.round(s * 100) / 100;
    e = Math.round(e * 100) / 100;
    prevWriteStart = s;

    return {
      ...act,
      start: s,
      startTime: s,
      end: e,
      endTime: e
    };
  });

  // Deduplicate / filter out any `highlight` or `underline` whose (x, y) center is within 60 units
  // of an earlier left-side marking so bars never pile up on top of each other.
  const keptLeftCenters = [];
  actions = actions.filter((act) => {
    if (act.type !== 'highlight' && act.type !== 'underline') return true;
    const cx = (act.xNorm ?? 0) + ((act.widthNorm ?? 0) / 2);
    const cy = (act.yNorm ?? 0) + ((act.heightNorm ?? 0) / 2);
    const tooClose = keptLeftCenters.some(
      (prev) => Math.hypot(cx - prev.cx, cy - prev.cy) < 60
    );
    if (tooClose) return false;
    keptLeftCenters.push({ cx, cy });
    return true;
  });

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
    if (segments.length > 0 && words.length > 0) {
      // Combine segment boundaries with inline word-level timestamps: [12.4s] word
      formattedTranscript = segments.map(seg => {
        const segWords = words.filter(w => w.start >= seg.start - 0.15 && w.end <= seg.end + 0.15);
        const inlineWords = segWords.length > 0
          ? segWords.map(w => `[${w.start.toFixed(1)}s] ${w.word}`).join(' ')
          : seg.text;
        return `Segment [${seg.start.toFixed(1)}s - ${seg.end.toFixed(1)}s]: ${inlineWords}`;
      }).join('\n');
    } else if (words.length > 0) {
      const CHUNK_SIZE = 10;
      const phraseLines = [];
      for (let i = 0; i < words.length; i += CHUNK_SIZE) {
        const chunk = words.slice(i, i + CHUNK_SIZE);
        const chunkStart = chunk[0].start;
        const chunkEnd = chunk[chunk.length - 1].end;
        const inlineWords = chunk.map(w => `[${w.start.toFixed(1)}s] ${w.word}`).join(' ');
        phraseLines.push(`Segment [${chunkStart.toFixed(1)}s - ${chunkEnd.toFixed(1)}s]: ${inlineWords}`);
      }
      formattedTranscript = phraseLines.join('\n');
    } else {
      formattedTranscript = segments
        .map(s => `Segment [${s.start.toFixed(1)}s - ${s.end.toFixed(1)}s]: "${s.text}"`)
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
1. KEYWORD-ANCHORED VOICE-TO-PEN SYNC & NON-STACKING LEFT MARKINGS:
   - Anchor each "write" step's "start" to the exact Whisper word timestamp where the teacher actually speaks the mathematical expression or value (e.g., "given side is 2", "area equals"), NOT earlier filler/introductory chatter, and keep consecutive steps evenly paced with zero pile-ups at the end!
   - Emit AT MOST 1 "highlight" (covering the key given value phrase) and AT MOST 1 "underline" (covering the target ask phrase) on distinct vertical rows—NEVER stack multiple highlights/underlines on the same coordinates!
2. STRICT UNIT ACCURACY & CLEAN UNICODE MATH (NO RAW LATEX):
   - ALWAYS preserve measurement units from the question and audio (cm, m, kg, s, cm², cm³) in Given, intermediate steps, and final boxed answers (e.g., "Given: side = 2 cm", "Area = side² = 2² = 4 cm²", "Perimeter = 4 × side = 4 × 2 = 8 cm").
   - NEVER output LaTeX commands (\frac, \times, \sqrt, \text, $)! Always write clean Unicode math symbols (½, ×, √, ², ₁, ₂).
   - Cross-check Whisper's audio transcript against the uploaded question image so phonetic transcription slips (such as "x1, y1" transcribed as "a1, b1") are corrected to the exact symbols in the question (x₁, y₁, x₂, y₂).
   - Include clean intermediate arithmetic (e.g., "Area = ½ × 10 × 20 = 5 × 20" -> "Area = 100") and frame the complete final evaluated answer inside the final green "box".
   - HONOR QUESTION FORMATTING INSTRUCTIONS: Read any formatting constraints printed on the question slide (e.g., "Give your answer to 1 decimal place", "in terms of π", "in km/h") and include that exact evaluated value in the final boxed step.
3. CONDITIONAL MCQ OPTION CIRCLING (STRICT):
   - Inspect the uploaded question image first: ONLY emit a "circle" action if explicit multiple-choice options ((A)/(B)/(C)/(D) or a)/b)/c)/d) or 1)/2)/3)/4)) are visibly printed in the image!
   - If the image is a subjective / worked-example problem with NO MCQ options, DO NOT emit any "circle" action — end cleanly with the final green "box" around the evaluated answer on the right panel.
   - When MCQ options ARE present, inspect the ENTIRE image height (y: 0..1000). The MCQ options sit in the LOWER HALF of the slide (y: 520 to 920), strictly below the question statement, with x typically around 110..260 for left-aligned options. NEVER place the circle in the top half (y: 0..450)! Set radiusX: 55-85, radiusY: 28-42.
4. GRANULAR CONTINUOUS STEPS: Generate bite-sized steps across the ENTIRE duration (${audioDuration}s). Never leave large dead gaps.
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
 * Tier 3: Groq Cascade (Whisper Large V3 Turbo + LLaMA 3.3 70B Versatile)
 * Transcript-driven whiteboard choreography when Gemini Vision is unavailable.
 */
async function callGroq(imagePath, audioPath, whisperData = null) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    throw new Error('GROQ_API_KEY is not configured');
  }

  const groq = new Groq({ apiKey });

  let activeWhisperData = whisperData;
  if (!activeWhisperData || (!activeWhisperData.formattedTranscript && (!activeWhisperData.segments || activeWhisperData.segments.length === 0))) {
    activeWhisperData = await transcribeAudioWithWhisper(audioPath);
  }

  if (!activeWhisperData || (!activeWhisperData.formattedTranscript && (!activeWhisperData.segments || activeWhisperData.segments.length === 0))) {
    throw new Error('Groq Whisper transcription produced no speech segments');
  }

  const transcriptText = activeWhisperData.formattedTranscript
    || activeWhisperData.segments.map(s => `[${s.start.toFixed(1)}s - ${s.end.toFixed(1)}s]: "${s.text}"`).join('\n');
  const totalAudioDuration = activeWhisperData.totalAudioDuration
    || getAudioDurationInSeconds(audioPath)
    || 55;

  console.log(`[AI Cascade] Step B (Groq): Feeding Whisper transcript (${totalAudioDuration}s) to LLaMA 3.3 70B...`);

  const promptWithTranscription = `
${PEDAGOGY_SYSTEM_PROMPT}

IMPORTANT — TRANSCRIPT-DRIVEN MODE (NO VISION INPUT):
Gemini Vision is temporarily unavailable, so you must choreograph the entire SmartBoard lesson strictly from the teacher's spoken Whisper transcript below.
- Extract the ACTUAL subject, topic, equations, numbers, intermediate steps, and final option letter/answer spoken by the teacher.
- Correct any phonetic Whisper slips (e.g., "a1, b1" -> "x₁, y₁") to standard textbook variables (x₁, y₁, x₂, y₂) and NEVER output LaTeX commands (\frac, \times, \sqrt) — always use clean Unicode symbols (½, ×, √, ², ₁, ₂).
- Include clean intermediate arithmetic (e.g., "Area = ½ × 10 × 20 = 5 × 20" -> "Area = 100") with each "write" step's [start, end] tightly locked to the exact Whisper word timestamps.
- Map spoken sentences continuously from 0.5s onward so there are no long dead gaps on the board.
- MANDATORY COMPLETENESS: Your JSON "actions" array MUST include BOTH Phase 1 ("highlight"/"underline" on the left) AND all Phase 3 ("write" derivation steps and final "box") spanning from 0.5s to ${totalAudioDuration}s. Never stop after Phase 1!
- HONOR FORMATTING CONSTRAINTS: If the teacher mentions a rounding/unit instruction (e.g. "to 1 decimal place", "in terms of π", "in km/h"), include that exact evaluated value (e.g. "c = √61 ≈ 7.8") in the final boxed step.
- NEVER invent unrelated formulas or placeholder steps. Every "write" step must reflect the exact math/concepts spoken in the transcript.
- Anchor each "write" step's "start" to the exact Whisper word timestamp where the teacher speaks the mathematical expression or value (NOT filler chatter), and keep steps evenly paced with zero pile-ups.
- ALWAYS preserve measurement units (cm, m, kg, s, cm², cm³) in Given, intermediate steps, and final boxed answers!
- Emit AT MOST 1 "highlight" and AT MOST 1 "underline" on distinct rows across the full phrase width (width: 220–420)—never stack multiple markings on the same coordinates!
- Emit a shape-aware "diagram" action ({ "type": "diagram", "shape": "rectangle" | "triangle" | "circle" | "motion", "widthLabel": "...", "heightLabel": "...", "label": "..." }) in the upper right solution area (x: 540, y: 175) when helpful. Never use "motion" for geometry problems!
- When a question asks for TWO quantities (e.g., Area & Perimeter), include BOTH complete derivations concisely and finish all "write" + "box" steps at least 0.8s before ${totalAudioDuration}s.
- Frame the final spoken answer with "type": "box" (color: "#16A34A"). ONLY emit a "circle" action in the lower half of the slide (y: 560..860) if the teacher explicitly announces an MCQ option letter (e.g., "Option A/B/C/D"); if it is a subjective / worked-example problem with no MCQ options, DO NOT emit any "circle" action!
- Set each "write" step's "start" to the exact word timestamp where the teacher begins saying that equation/value, and set "end" to the exact word timestamp where the teacher finishes saying that line.
- Lock every action's "start" and "end" timestamp to the exact spoken word timestamps below, and set "totalDuration": ${totalAudioDuration}.

GROUND-TRUTH WHISPER TIMESTAMPS:
${transcriptText}
`;

  const groqModels = [
    'llama-3.3-70b-versatile',
    'openai/gpt-oss-120b',
    'qwen/qwen3.8-27b',
    'openai/gpt-oss-20b'
  ];

  let chatCompletion = null;
  let lastGroqErr = null;
  for (const groqModel of groqModels) {
    try {
      chatCompletion = await groq.chat.completions.create({
        model: groqModel,
        messages: [
          {
            role: 'system',
            content: 'You are an expert educator and whiteboard choreographing engine. Extract only the actual equations, numbers, and concepts spoken in the transcript. Always return strictly valid JSON matching the schema.'
          },
          {
            role: 'user',
            content: promptWithTranscription
          }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.15
      });
      if (chatCompletion?.choices?.[0]?.message?.content) {
        console.log(`[AI Cascade] Groq Tier 3 succeeded using model: ${groqModel}`);
        break;
      }
    } catch (groqChatErr) {
      console.warn(`[AI Cascade] Groq model ${groqModel} failed:`, groqChatErr.message);
      lastGroqErr = groqChatErr;
    }
  }

  if (!chatCompletion) {
    throw lastGroqErr || new Error('All Groq Tier 3 chat models failed');
  }

  const rawJson = chatCompletion.choices?.[0]?.message?.content;
  if (!rawJson) {
    throw new Error('Empty response from Groq LLaMA 3.3 70B');
  }

  const parsed = JSON.parse(rawJson);
  const targetDuration = totalAudioDuration || parsed.totalDuration || 55;
  return {
    title: parsed.title || 'SmartBoard Lesson',
    topic: parsed.topic || 'Concept Explanation',
    totalDuration: targetDuration,
    actions: normalizeActions(parsed.actions || [], targetDuration, true)
  };
}

/**
 * MASTER CASCADE FUNCTION: Layer 2 of Zero-Limit Architecture
 * Tries Tier 1 (gemini-2.5-flash) -> Tier 2 (gemini-2.5-flash-lite) -> Tier 3 (Groq Whisper+LLaMA)
 * Throws HTTP 503 if all AI tiers fail (never returns hardcoded fake lessons).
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
  // TIER 3: Groq Transcript-Driven Backup (Whisper + LLaMA 3.3 70B)
  // -------------------------------------------------------------
  if (process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim() !== '') {
    try {
      console.log('[AI Cascade] Attempting Tier 3: Groq (Whisper + LLaMA 3.3 70B)...');
      const result = await callGroq(imagePath, audioPath, whisperData);
      return {
        ...result,
        source: 'groq-whisper-llama',
        isWhisperAnchored: true
      };
    } catch (tier3Err) {
      console.warn('[AI Cascade] Tier 3 (Groq) failed:', tier3Err.message);
    }
  }

  // -------------------------------------------------------------
  // ALL TIERS FAILED: Return clean 503 error (never fake Kinematics)
  // -------------------------------------------------------------
  const err = new Error('AI service temporarily busy, please click Generate again');
  err.status = 503;
  throw err;
}
