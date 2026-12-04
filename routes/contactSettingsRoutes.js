// backend/routes/contactSettingsRoutes.js
import express from 'express';
import {
    getContactSettings,
    updateContactSettings,
    getPublicContactSettings
} from '../controllers/contactSettingsController.js';
import { protect } from '../middleware/auth.js';
import { checkPermission, requireMainAdmin } from '../middleware/subUserAuth.js';

const router = express.Router();

// ============================================
// PUBLIC ROUTE
// ============================================
router.get('/contact-settings/public', getPublicContactSettings);

// ============================================
// ADMIN ROUTES
// ============================================
router.get('/admin/contact-settings', protect, checkPermission('contact-settings'), getContactSettings);
router.put('/admin/contact-settings', protect, checkPermission('contact-settings'), updateContactSettings);

export default router;