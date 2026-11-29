import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { uploadLessonFiles } from '../middleware/upload.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import Lesson from '../models/Lesson.js';
import { isDbConnected } from '../config/db.js';
import { generateTeacherFlow } from '../services/aiCascade.js';

const REAL_AI_SOURCES = new Set([
  'gemini-2.5-flash-whisper',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.5-flash-lite-whisper',
  'groq-whisper-llama'
]);

const router = express.Router();

// Resilient In-Memory Fallback Cache when MongoDB is offline
const inMemoryCache = new Map();

/**
 * GET /api/health
 * Returns service status, database connectivity & AI cascade readiness
 */
router.get('/health', (req, res) => {
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== '');
  const groqConfigured = Boolean(process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim() !== '');

  res.status(200).json({
    success: true,
    app: "ITF - Invisible Teacher Flow",
    stage: "Layer 2 AI Cascade Ready",
    database: isDbConnected() ? "MongoDB Atlas Connected" : "In-Memory Fallback",
    cachedCount: isDbConnected() ? "MongoDB Managed" : inMemoryCache.size,
    aiProviders: {
      gemini: geminiConfigured,
      groq: groqConfigured
    },
    tierStatus: {
      tier1: geminiConfigured ? "gemini-2.5-flash (Active)" : "Offline (No API Key)",
      tier2: geminiConfigured ? "gemini-2.5-flash-lite (Active)" : "Offline (No API Key)",
      tier3: groqConfigured ? "groq-whisper-llama (Active)" : "Offline (No API Key)"
    },
    timestamp: new Date().toISOString()
  });
});

/**
 * GET /api/lessons
 * GET /api/lessons (and /api/projects alias)
 * Returns recent lessons for reloading past SmartBoard sessions
 */
async function listRecentLessons(req, res, next) {
  try {
    let lessons = [];

      if (isDbConnected()) {
        lessons = await Lesson.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(20);
      } else {
        lessons = Array.from(inMemoryCache.values())
          .reverse()
          .filter((l) => String(l.userId) === String(req.user.id))
          .slice(0, 20);
      }

    res.status(200).json({
      success: true,
      count: lessons.length,
      source: isDbConnected() ? "mongodb" : "in-memory",
      lessons,
      projects: lessons
    });
  } catch (err) {
    next(err);
  }
}

router.get('/lessons', requireAuth, listRecentLessons);
router.get('/projects', requireAuth, listRecentLessons);

/**
 * GET /api/lessons/:id
 * Fetches a single lesson by ID or contentHash
 */
router.get('/lessons/:id', requireAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    let lesson = null;

    if (isDbConnected()) {
      if (id.match(/^[0-9a-fA-F]{24}$/)) {
        lesson = await Lesson.findById(id);
      }
      if (!lesson) {
        lesson = await Lesson.findOne({ contentHash: id });
      }
    } else {
      lesson = inMemoryCache.get(id) ||
        Array.from(inMemoryCache.values()).find(l => l._id === id || l.contentHash === id);
    }

    if (!lesson) {
      return res.status(404).json({
        success: false,
        error: "Lesson not found"
      });
    }

    if (lesson.userId && String(lesson.userId) !== String(req.user.id)) {
      return res.status(403).json({
        success: false,
        error: "Forbidden: you do not have access to this lesson"
      });
    }

    res.status(200).json({
      success: true,
      lesson
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/lessons/:id
 * Allows saving edited annotation steps and timeline adjustments from the frontend Edit Drawer
 */
router.put('/lessons/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, actions, annotations } = req.body;
    const updateData = {};

    if (title !== undefined) updateData.title = title;
    if (actions !== undefined) updateData.actions = actions;
    else if (annotations !== undefined) updateData.actions = annotations;

    let updatedLesson = null;

    if (isDbConnected()) {
      if (id.match(/^[0-9a-fA-F]{24}$/)) {
        updatedLesson = await Lesson.findByIdAndUpdate(id, { $set: updateData }, { new: true });
      }
      if (!updatedLesson) {
        updatedLesson = await Lesson.findOneAndUpdate({ contentHash: id }, { $set: updateData }, { new: true });
      }
    } else {
      // In-memory update
      let target = inMemoryCache.get(id);
      if (!target) {
        target = Array.from(inMemoryCache.values()).find(l => l._id === id || l.contentHash === id);
      }
      if (target) {
        Object.assign(target, updateData);
        inMemoryCache.set(target.contentHash, target);
        updatedLesson = target;
      }
    }

    if (!updatedLesson) {
      return res.status(404).json({
        success: false,
        error: "Lesson not found for update"
      });
    }

    res.status(200).json({
      success: true,
      message: "Lesson updated successfully",
      lesson: updatedLesson
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/generate
 * Layer 1 SHA-256 Cache + Layer 2 Multimodal AI Cascade
 * 1. Checks Layer 1 Cache (<20ms, 0 AI calls)
 * 2. On miss: invokes Layer 2 Cascade (Gemini 2.5 Flash -> Flash Lite -> Groq -> Offline Failsafe)
 * 3. Saves and returns the structured SmartBoard lesson
 */
router.post('/generate', requireAuth, uploadLessonFiles, async (req, res, next) => {
  try {
    const imageFile = req.files?.image?.[0] || req.files?.slide?.[0];
    const audioFile = req.files?.audio?.[0];

    // Validate both files
    if (!imageFile || !audioFile) {
      return res.status(400).json({
        success: false,
        error: "Both question image ('image' or 'slide') and teacher audio ('audio') files are required."
      });
    }

    // Step 1: Compute SHA-256 content hash combining image + audio buffer
    const [imageBuffer, audioBuffer] = await Promise.all([
      fs.promises.readFile(imageFile.path),
      fs.promises.readFile(audioFile.path)
    ]);

    const contentHash = crypto
      .createHash('sha256')
      .update(imageBuffer)
      .update(audioBuffer)
      .digest('hex');

    const port = process.env.PORT || 5000;
    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const host = req.get('host') || `localhost:${port}`;
    const baseUrl = `${protocol}://${host}`;

    const imageUrl = `${baseUrl}/uploads/${imageFile.filename}`;
    const audioUrl = `${baseUrl}/uploads/${audioFile.filename}`;

    // Base64 fallback for Render restarts & ephemeral disks (< 2MB)
    let imageDataUrl = "";
    if (imageBuffer.length < 2 * 1024 * 1024) {
      imageDataUrl = `data:${imageFile.mimetype || 'image/png'};base64,${imageBuffer.toString('base64')}`;
    }

    // Step 2: Layer 1 Cache Lookup (MongoDB or in-memory)
    let cachedLesson = null;
    if (isDbConnected()) {
      cachedLesson = await Lesson.findOne({ contentHash });
    } else {
      cachedLesson = inMemoryCache.get(contentHash);
    }

    // Ignore any stale fallback entry that might still exist
    if (cachedLesson && !REAL_AI_SOURCES.has(cachedLesson.source)) {
      console.log(`[POST /api/generate] Ignoring non-AI cached entry (${cachedLesson.source}) for hash ${contentHash}`);
      cachedLesson = null;
    }

    // If Found in Layer 1 Cache: Refresh file URLs to newly uploaded files and return immediately (<20ms, 0 AI calls)
    if (cachedLesson) {
      console.log(`[POST /api/generate] Layer 1 Cache hit for hash ${contentHash}. Refreshing file URLs on disk...`);

      // Update cached paths with newly uploaded files so links always point to live files on disk
      cachedLesson.imageUrl = imageUrl;
      cachedLesson.audioUrl = audioUrl;
      if (imageDataUrl) {
        cachedLesson.imageDataUrl = imageDataUrl;
      }

      if (isDbConnected() && typeof cachedLesson.save === 'function') {
        await cachedLesson.save().catch(err => {
          console.warn('[POST /api/generate] Failed to update cached file paths in DB:', err.message);
        });
      }
      inMemoryCache.set(contentHash, cachedLesson);

      const lessonObj = cachedLesson.toObject ? cachedLesson.toObject() : cachedLesson;
      const finalImageDataUrl = lessonObj.imageDataUrl || imageDataUrl || "";

      return res.status(200).json({
        success: true,
        cached: true,
        source: isDbConnected() ? "mongodb-layer1-cache" : "memory-layer1-cache",
        contentHash: lessonObj.contentHash,
        title: lessonObj.title,
        topic: lessonObj.topic,
        imageUrl,
        audioUrl,
        imageDataUrl: finalImageDataUrl,
        totalDuration: lessonObj.totalDuration || 55,
        actions: lessonObj.actions,
        annotations: lessonObj.actions,
        lesson: {
          ...lessonObj,
          imageUrl,
          audioUrl,
          imageDataUrl: finalImageDataUrl
        }
      });
    }

    // Step 3: Layer 1 Cache Miss -> Invoke Layer 2 AI Cascade
    console.log(`[POST /api/generate] Cache miss for hash ${contentHash}. Triggering Layer 2 AI Cascade...`);

    const generatedFlow = await generateTeacherFlow({
      imagePath: imageFile.path,
      imageMimeType: imageFile.mimetype,
      audioPath: audioFile.path,
      audioMimeType: audioFile.mimetype
    });

    const lessonData = {
      contentHash,
      title: generatedFlow.title || "SmartBoard Lesson",
      topic: generatedFlow.topic || (imageFile.originalname ? path.parse(imageFile.originalname).name : "Custom Question"),
      imageUrl,
      audioUrl,
      imageDataUrl,
      source: generatedFlow.source,
      totalDuration: generatedFlow.totalDuration || 55,
      actions: generatedFlow.actions || [],
      createdAt: new Date()
    };

    const isCacheableAI = REAL_AI_SOURCES.has(generatedFlow.source);
    let savedLesson = null;

    if (isCacheableAI) {
      lessonData.userId = req.user.id;
      lessonData.ownerEmail = req.user.email || '';
      if (isDbConnected()) {
        savedLesson = await Lesson.create(lessonData);
      } else {
        savedLesson = {
          _id: `mem-${Date.now()}`,
          ...lessonData
        };
        inMemoryCache.set(contentHash, savedLesson);
      }
    } else {
      console.warn(`[POST /api/generate] Skipping cache save for non-standard source: ${generatedFlow.source}`);
      savedLesson = {
        _id: `nocache-${Date.now()}`,
        ...lessonData
      };
    }

    const resObj = savedLesson.toObject ? savedLesson.toObject() : savedLesson;

    res.status(200).json({
      success: true,
      cached: false,
      source: generatedFlow.source,
      contentHash: resObj.contentHash,
      title: resObj.title,
      topic: resObj.topic,
      imageUrl: resObj.imageUrl,
      audioUrl: resObj.audioUrl,
      imageDataUrl: resObj.imageDataUrl || imageDataUrl || "",
      totalDuration: resObj.totalDuration,
      actions: resObj.actions,
      annotations: resObj.actions,
      lesson: resObj
    });
  } catch (err) {
    next(err);
  }
});

export default router;
