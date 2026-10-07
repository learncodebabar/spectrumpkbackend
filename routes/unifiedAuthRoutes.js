// backend/routes/unifiedAuthRoutes.js
import express from 'express';
import { unifiedLogin } from '../controllers/authController.js';

const router = express.Router();

// ============================================
// UNIFIED LOGIN — public
// ============================================
router.post('/unified-login', unifiedLogin);

export default router;