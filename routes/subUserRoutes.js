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
import { protectSubUser } from '../middleware/subUserAuth.js';  // Sub-user auth

const router = express.Router();

// ============================================
// PUBLIC (sub-user login)
// ============================================
router.post('/admin/sub-users/login', subUserLogin);
router.get('/admin/available-pages', getAvailablePages);

// ============================================
// ADMIN PROTECTED — manage sub-users
// ============================================
router.post('/admin/sub-users', protect, createSubUser);
router.get('/admin/sub-users', protect, getAllSubUsers);
router.get('/admin/sub-users/:id', protect, getSubUserById);
router.put('/admin/sub-users/:id', protect, updateSubUser);
router.delete('/admin/sub-users/:id', protect, deleteSubUser);

export default router;