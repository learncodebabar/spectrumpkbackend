// backend/routes/subUserRoutes.js
import express from 'express';
import {
    createSubUser,
    getAllSubUsers,
    getSubUserById,
    updateSubUser,
    deleteSubUser,
    subUserLogin,
    getAvailablePages
} from '../controllers/subUserController.js';
import { protect } from '../middleware/auth.js';           // Admin auth
import { protectSubUser, requireMainAdmin } from '../middleware/subUserAuth.js';  // Sub-user auth

const router = express.Router();

// ============================================
// PUBLIC (sub-user login)
// ============================================
router.post('/admin/sub-users/login', subUserLogin);
router.get('/admin/available-pages', getAvailablePages);

// ============================================
// ADMIN PROTECTED — manage sub-users
// ============================================
router.post('/admin/sub-users', protect, requireMainAdmin, createSubUser);
router.get('/admin/sub-users', protect, requireMainAdmin, getAllSubUsers);
router.get('/admin/sub-users/:id', protect, requireMainAdmin, getSubUserById);
router.put('/admin/sub-users/:id', protect, requireMainAdmin, updateSubUser);
router.delete('/admin/sub-users/:id', protect, requireMainAdmin, deleteSubUser);

export default router;