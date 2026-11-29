import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import lessonRoutes from './routes/lessonRoutes.js';
import authRoutes from './routes/authRoutes.js';
import { uploadDir } from './middleware/upload.js';
import { connectDB, isDbConnected } from './config/db.js';
import Lesson from './models/Lesson.js';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;
const HOST = process.env.NODE_ENV === 'production' ? '0.0.0.0' : (process.env.HOST || 'localhost');

// Enable reverse proxy support (e.g. Render / Heroku / Cloudflare SSL)
app.set('trust proxy', 1);

// Purge any stale fallback or mismatched kinematics cache entries from MongoDB on startup
async function purgeStaleFallbackCache() {
  if (!isDbConnected()) return;
  try {
    const fallbackRes = await Lesson.deleteMany({ source: /fallback/i });
    const kinematicsRes = await Lesson.deleteMany({
      'actions.text': /v\s*=\s*ds\/dt/i,
      topic: { $not: /kinematics/i },
      title: { $not: /kinematics/i }
    });
    const purged = (fallbackRes.deletedCount || 0) + (kinematicsRes.deletedCount || 0);
    if (purged > 0) {
      console.log(`🧹 Purged ${purged} stale fallback/kinematics cache entries from MongoDB`);
    } else {
      console.log('🧹 MongoDB cache clean (0 stale fallback entries found)');
    }
  } catch (err) {
    console.warn('⚠️ Failed to purge stale fallback cache:', err.message);
  }
}

// Connect to MongoDB Atlas (with graceful in-memory fallback)
connectDB().then((connected) => {
  if (connected) {
    purgeStaleFallbackCache();
  }
});

// Dynamic CORS configuration supporting Vercel and local development
const defaultAllowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173'
];

if (process.env.FRONTEND_URL) {
  const configuredOrigins = process.env.FRONTEND_URL.split(',').map(s => s.trim()).filter(Boolean);
  defaultAllowedOrigins.push(...configuredOrigins);
}

app.use(cors({
  origin: (origin, callback) => {
    // Allow non-browser requests (e.g. curl, server-to-server, health checks)
    if (!origin) return callback(null, true);
    if (defaultAllowedOrigins.includes(origin)) return callback(null, true);
    // Allow any Vercel preview or production deployment (*.vercel.app)
    if (/^https:\/\/.*\.vercel\.app$/.test(origin)) return callback(null, true);
    // Allow onrender.com origins
    if (/^https:\/\/.*\.onrender\.com$/.test(origin)) return callback(null, true);
    // Permissive fallback so testing and custom domains are not blocked
    return callback(null, true);
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

// Body parsing middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve uploaded files statically at /uploads with crossOrigin headers
app.use('/uploads', express.static(uploadDir, {
  setHeaders: (res) => {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Cross-Origin-Resource-Policy', 'cross-origin');
    res.set('Cross-Origin-Embedder-Policy', 'credentialless');
  }
}));

// Mount REST API routes
app.use('/api/auth', authRoutes);
app.use('/api', lessonRoutes);

// Root informational endpoint
app.get('/', (req, res) => {
  res.status(200).json({
    name: 'ITF (Invisible Teacher Flow) API',
    status: 'Running',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      generate: '/api/generate'
    }
  });
});

// Global Error Handler (Multer & Server errors)
app.use((err, req, res, next) => {
  console.error('API Error:', err);

  // Handle Multer file limit errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      error: 'File size exceeds maximum allowed limit of 50MB.'
    });
  }

  // Handle custom validation or unexpected errors
  res.status(err.status || 400).json({
    success: false,
    error: err.message || 'Internal Server Error'
  });
});

// Start Express server
app.listen(PORT, HOST, () => {
  console.log(`🚀 ITF Backend Core running at http://${HOST}:${PORT}`);
  console.log(`📁 Static uploads served from ${uploadDir}`);
  console.log(`🩺 Health check ready at http://${HOST}:${PORT}/api/health`);
});
