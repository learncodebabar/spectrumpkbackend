// backend/utils/safeUpload.js
// Builds stored file names from the file's type, never from the name the
// user sent. That way an upload can't be saved as .html/.svg/.js and then
// run as a page on this domain, and names can't be guessed.
import crypto from 'crypto';

const EXT_BY_MIME = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'application/pdf': '.pdf'
};

export const extForMime = (mimetype) => {
    const ext = EXT_BY_MIME[String(mimetype || '').toLowerCase()];
    if (!ext) {
        const err = new Error('Only JPG, PNG, WEBP and PDF files are allowed');
        err.status = 400;
        throw err;
    }
    return ext;
};

// Checks the first bytes really match the declared type.
const looksLike = (buf, ext) => {
    if (!buf || buf.length < 12) return false;
    switch (ext) {
        case '.jpg': return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
        case '.png': return buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
        case '.webp': return buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP';
        case '.pdf': return buf.toString('ascii', 0, 5) === '%PDF-';
        default: return false;
    }
};

/** Random, unguessable name with an extension taken from the file type. */
export const randomFileName = (prefix, mimetype) =>
    `${prefix}_${crypto.randomBytes(16).toString('hex')}${extForMime(mimetype)}`;

/**
 * For multer memory-storage files (file.buffer): checks the content matches
 * the declared type and returns a safe file name to write it under.
 */
export const safeFileName = (prefix, file) => {
    const ext = extForMime(file.mimetype);
    if (file.buffer && !looksLike(file.buffer, ext)) {
        const err = new Error('File content does not match its type. Upload a real JPG, PNG, WEBP or PDF.');
        err.status = 400;
        throw err;
    }
    return `${prefix}_${crypto.randomBytes(16).toString('hex')}${ext}`;
};
