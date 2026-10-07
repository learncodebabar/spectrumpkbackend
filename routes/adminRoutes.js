// backend/routes/adminRoutes.js
import express from 'express';
import {
    signUp,
    verifySignUpOTP,
    resendOTP,
    signIn,
    verifyLoginOTP,
    getCurrentAdmin,
    getAllAdmins,
    getAdminById,
    updateAdmin,
    deleteAdmin,
    changePassword,
    forgotPassword,
    verifyResetOTP,
    resetPassword
} from '../controllers/adminController.js';

// ✅ Import agent controller functions
import {
    getAllAgents,
    getPendingAgents,
    getAgentById,
    approveAgent,
    rejectAgent,
    setPendingStatus,
    deleteAgent,
    // ⭐ RENEWAL FUNCTIONS — agentController se
    getRenewalRequests,
    approveRenewal,
    rejectRenewal
} from '../controllers/agentController.js';

// ⭐ Import payment controller functions
import {
    createPayment,
    getAllPayments,
    getPaymentById,
    updatePayment,
    deletePayment,
    getPaymentStats,
    getAgentPaymentSummary,
    getDailyReport
} from '../controllers/paymentController.js';

import { protect } from '../middleware/auth.js';

const router = express.Router();

// ============================================
// PUBLIC ROUTES
// ============================================
router.post('/signup', signUp);
router.post('/verify-signup', verifySignUpOTP);
router.post('/resend-otp', resendOTP);
router.post('/signin', signIn);
router.post('/verify-login-otp', verifyLoginOTP);

// ⭐ FORGOT PASSWORD — OTP-based 3-step flow
router.post('/forgot-password', forgotPassword);        // Step 1: Send OTP
router.post('/verify-reset-otp', verifyResetOTP);       // Step 2: Verify OTP
router.post('/reset-password', resetPassword);          // Step 3: Set new password

// ============================================
// ⭐ SPECIFIC ROUTES (PEHLE)
// ============================================

// Profile
router.get('/profile', protect, getCurrentAdmin);
router.get('/all', protect, getAllAdmins);

// ============================================
// AGENT MANAGEMENT ROUTES
// ============================================
router.get('/agents', protect, getAllAgents);
router.get('/agents/pending', protect, getPendingAgents);

// ⭐ RENEWAL ROUTES — MUST be before /agents/:id
router.get('/agents/renewals', protect, getRenewalRequests);
router.put('/agents/renewals/approve/:id', protect, approveRenewal);
router.put('/agents/renewals/reject/:id', protect, rejectRenewal);

// ⭐ These come AFTER renewal routes
router.put('/agents/approve/:id', protect, approveAgent);
router.put('/agents/reject/:id', protect, rejectAgent);
router.put('/agents/pending/:id', protect, setPendingStatus);
router.delete('/agents/:id', protect, deleteAgent);
router.get('/agents/:id', protect, getAgentById);

// ============================================
// ⭐ PAYMENT ROUTES (MUST BE BEFORE /:id)
// ============================================

// Payment stats & reports
router.get('/payments/stats', protect, getPaymentStats);
router.get('/payments/daily-report', protect, getDailyReport);
router.get('/payments/agent/:agentId/summary', protect, getAgentPaymentSummary);

// Payment CRUD
router.post('/payments', protect, createPayment);
router.get('/payments', protect, getAllPayments);
router.get('/payments/:id', protect, getPaymentById);
router.put('/payments/:id', protect, updatePayment);
router.delete('/payments/:id', protect, deletePayment);

// ============================================
// ⚠️ GENERIC ROUTES (SABSE AAKHIR MEIN)
// Ye :id wale routes hain — inko LAST mein rakho
// ============================================
router.put('/:id/change-password', protect, changePassword);
router.get('/:id', protect, getAdminById);
router.put('/:id', protect, updateAdmin);
router.delete('/:id', protect, deleteAdmin);

export default router;