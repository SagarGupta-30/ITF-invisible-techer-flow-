import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure backend/uploads directory exists automatically
export const uploadDir = path.resolve(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure Multer Disk Storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Unique filename: timestamp-fieldname.extension
    const uniqueSuffix = Date.now();
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uniqueSuffix}-${file.fieldname}${ext}`);
  }
});

// File validation filter for image and audio formats
const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();

  // Allow 'image' or 'slide' field name
  if (file.fieldname === 'image' || file.fieldname === 'slide') {
    const allowedImageExts = ['.png', '.jpg', '.jpeg', '.webp'];
    if (allowedImageExts.includes(ext) || file.mimetype.startsWith('image/')) {
      return cb(null, true);
    }
    return cb(new Error(`Invalid image file format (${ext}). Allowed: .png, .jpg, .jpeg, .webp`));
  }

  // Allow 'audio' field name
  if (file.fieldname === 'audio') {
    const allowedAudioExts = ['.mp3', '.wav', '.m4a', '.ogg', '.webm', '.mov'];
    if (allowedAudioExts.includes(ext) || file.mimetype.startsWith('audio/') || file.mimetype.includes('video/quicktime') || file.mimetype.includes('video/mp4')) {
      return cb(null, true);
    }
    return cb(new Error(`Invalid audio file format (${ext}). Allowed: .mp3, .wav, .m4a, .ogg, .webm, .mov`));
  }

  cb(new Error(`Unexpected upload field: ${file.fieldname}`));
};

// Export Multer upload middleware with 50MB limit
export const uploadLessonFiles = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB
  }
}).fields([
  { name: 'image', maxCount: 1 },
  { name: 'slide', maxCount: 1 },
  { name: 'audio', maxCount: 1 }
]);
