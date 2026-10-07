// backend/routes/contactSettingsRoutes.js
import express from 'express';
import {
    getContactSettings,
    updateContactSettings,
    getPublicContactSettings
} from '../controllers/contactSettingsController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// ============================================
// PUBLIC ROUTE
// ============================================
router.get('/contact-settings/public', getPublicContactSettings);

// ============================================
// ADMIN ROUTES
// ============================================
router.get('/admin/contact-settings', protect, getContactSettings);
router.put('/admin/contact-settings', protect, updateContactSettings);

export default router;