// backend/routes/agentRoutes.js
import express from 'express';
import multer from 'multer';
import {
    signUp,
    verifyOTP,
    resendOTP,
    login,
    getProfile,
    updateProfile,
    changePassword,
    getCertificate,
    requestRenewal,
    forgotPassword,
    verifyResetOTP,
    resetPassword
} from '../controllers/agentController.js';
import { protectAgent } from '../middleware/auth.js';

const router = express.Router();

// ===== MULTER CONFIG =====
const storage = multer.memoryStorage();
const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only JPG, PNG and PDF are allowed.'));
        }
    }
});

// ============================================
// PUBLIC ROUTES
// ============================================
router.post(
    '/signup',
    upload.fields([
        { name: 'idFile', maxCount: 1 },
        { name: 'signature', maxCount: 1 }
    ]),
    signUp
);
router.post('/verify-otp', verifyOTP);
router.post('/resend-otp', resendOTP);
router.post('/login', login);

// ============================================
// FORGOT PASSWORD — OTP-based 3-step flow
// ============================================
router.post('/forgot-password', forgotPassword);        // Step 1: Send OTP
router.post('/verify-reset-otp', verifyResetOTP);       // Step 2: Verify OTP
router.post('/reset-password', resetPassword);          // Step 3: Reset Password

// ============================================
// AGENT PROTECTED ROUTES
// ============================================

// ⭐ Certificate — MUST be before generic /:id
router.get('/certificate', protectAgent, getCertificate);
router.post('/certificate/request-renewal', protectAgent, requestRenewal);

// ⭐ Profile
router.get('/profile', protectAgent, getProfile);

// ⭐ Update Profile (with file uploads)
// Auth runs before the upload so anonymous requests can't send files.
// The controller always updates the logged-in agent, whatever :id says.
router.put(
    '/:id',
    protectAgent,
    upload.fields([
        { name: 'idFile', maxCount: 1 },
        { name: 'profileImage', maxCount: 1 }
    ]),
    updateProfile
);

// ⭐ Change Password
router.put('/:id/change-password', protectAgent, changePassword);

export default router;