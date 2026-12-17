import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Upewnij się, że folder uploads/avatars istnieje
const avatarsDir = path.join(__dirname, '../../uploads/avatars');
if (!fs.existsSync(avatarsDir)) {
  fs.mkdirSync(avatarsDir, { recursive: true });
}

// Konfiguracja multer dla avatarów
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, avatarsDir);
  },
  filename: (req, file, cb) => {
    const userId = req.user?.userId || 'unknown';
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    const filename = `user_${userId}_${timestamp}${ext}`;
    cb(null, filename);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error('Tylko pliki obrazów (JPEG, JPG, PNG, GIF, WEBP) są dozwolone!'), false);
  }
};

export const uploadAvatar = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
  fileFilter: fileFilter,
});

// Konfiguracja multer dla plików wniosków instruktora
const instructorRequestsDir = path.join(__dirname, '../../uploads/instructor-requests');
if (!fs.existsSync(instructorRequestsDir)) {
  fs.mkdirSync(instructorRequestsDir, { recursive: true });
}

const instructorRequestStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, instructorRequestsDir);
  },
  filename: (req, file, cb) => {
    const userId = req.user?.userId || 'unknown';
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    const filename = `request_${userId}_${timestamp}_${Math.random().toString(36).substring(7)}${ext}`;
    cb(null, filename);
  },
});

// Filtrowanie plików - różne typy dokumentów
const instructorRequestFileFilter = (req, file, cb) => {
  // Pozwól na różne typy plików: PDF, DOC, DOCX, obrazy
  const allowedTypes = /pdf|doc|docx|jpeg|jpg|png|gif|webp|txt/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype) || 
                   file.mimetype === 'application/msword' ||
                   file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  if (extname || mimetype) {
    cb(null, true);
  } else {
    cb(new Error('Nieobsługiwany typ pliku. Dozwolone: PDF, DOC, DOCX, obrazy, TXT'), false);
  }
};

export const uploadInstructorRequestFiles = multer({
  storage: instructorRequestStorage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB per file
  },
  fileFilter: instructorRequestFileFilter,
});

// Konfiguracja multer dla miniatur kursów
const thumbnailsDir = path.join(__dirname, '../../uploads/thumbnails');
if (!fs.existsSync(thumbnailsDir)) {
  fs.mkdirSync(thumbnailsDir, { recursive: true });
}

const thumbnailStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, thumbnailsDir);
  },
  filename: (req, file, cb) => {
    const userId = req.user?.userId || 'unknown';
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    const filename = `thumbnail_${userId}_${timestamp}${ext}`;
    cb(null, filename);
  },
});

const thumbnailFileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error('Tylko pliki obrazów (JPEG, JPG, PNG, GIF, WEBP) są dozwolone dla miniatur!'), false);
  }
};

export const uploadThumbnail = multer({
  storage: thumbnailStorage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
  fileFilter: thumbnailFileFilter,
});

// Konfiguracja multer dla wideo kursów
const videosDir = path.join(__dirname, '../../uploads/videos');
if (!fs.existsSync(videosDir)) {
  fs.mkdirSync(videosDir, { recursive: true });
}

const videoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, videosDir);
  },
  filename: (req, file, cb) => {
    const userId = req.user?.userId || 'unknown';
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    const filename = `video_${userId}_${timestamp}${ext}`;
    cb(null, filename);
  },
});

const videoFileFilter = (req, file, cb) => {
  const allowedTypes = /mp4|mov|avi|mkv|webm/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype) || 
                   file.mimetype === 'video/mp4' ||
                   file.mimetype === 'video/quicktime' ||
                   file.mimetype === 'video/x-msvideo' ||
                   file.mimetype === 'video/x-matroska' ||
                   file.mimetype === 'video/webm';

  if (extname || mimetype) {
    cb(null, true);
  } else {
    cb(new Error('Tylko pliki wideo (MP4, MOV, AVI, MKV, WEBM) są dozwolone!'), false);
  }
};

export const uploadVideo = multer({
  storage: videoStorage,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500MB
  },
  fileFilter: videoFileFilter,
});
