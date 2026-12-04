// backend/middleware/upload.js
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { randomFileName } from '../utils/safeUpload.js';
import { fileURLToPath } from 'url';

// ✅ __dirname setup for ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ============================================
// UPLOAD DIRECTORY
// ============================================
const uploadDir = path.join(__dirname, '../uploads');

// Create directory if not exists
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
    console.log('✅ Upload directory created:', uploadDir);
}

// ============================================
// STORAGE CONFIGURATION
// ============================================
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        // Random name + extension from the file type (never the user's file name),
        // so files can't be guessed or saved as .html and run in the browser.
        try {
            cb(null, randomFileName('doc', file.mimetype));
        } catch (err) {
            cb(err);
        }
    }
});

// ============================================
// FILE FILTER
// ============================================
const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp',
        'application/pdf'
    ];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Only JPG, PNG, WEBP and PDF files are allowed'), false);
    }
};

// ============================================
// MULTER INSTANCE
// ============================================
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB
    },
    fileFilter: fileFilter
});

// ✅ YE LINE ZAROORI HAI
export default upload;