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
import { checkPermission, requireMainAdmin } from '../middleware/subUserAuth.js';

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
router.get('/all', protect, requireMainAdmin, getAllAdmins);

// ============================================
// AGENT MANAGEMENT ROUTES
// ============================================
router.get('/agents', protect, checkPermission('agents', 'payments', 'applications', 'renewals'), getAllAgents);
router.get('/agents/pending', protect, checkPermission('agents'), getPendingAgents);

// ⭐ RENEWAL ROUTES — MUST be before /agents/:id
router.get('/agents/renewals', protect, checkPermission('renewals'), getRenewalRequests);
router.put('/agents/renewals/approve/:id', protect, checkPermission('renewals'), approveRenewal);
router.put('/agents/renewals/reject/:id', protect, checkPermission('renewals'), rejectRenewal);

// ⭐ These come AFTER renewal routes
router.put('/agents/approve/:id', protect, checkPermission('agents'), approveAgent);
router.put('/agents/reject/:id', protect, checkPermission('agents'), rejectAgent);
router.put('/agents/pending/:id', protect, checkPermission('agents'), setPendingStatus);
router.delete('/agents/:id', protect, checkPermission('agents'), deleteAgent);
router.get('/agents/:id', protect, checkPermission('agents', 'payments', 'applications', 'renewals'), getAgentById);

// ============================================
// ⭐ PAYMENT ROUTES (MUST BE BEFORE /:id)
// ============================================

// Payment stats & reports
router.get('/payments/stats', protect, checkPermission('payments', 'dashboard'), getPaymentStats);
router.get('/payments/daily-report', protect, checkPermission('payments'), getDailyReport);
router.get('/payments/agent/:agentId/summary', protect, checkPermission('payments'), getAgentPaymentSummary);

// Payment CRUD
router.post('/payments', protect, checkPermission('payments'), createPayment);
router.get('/payments', protect, checkPermission('payments'), getAllPayments);
router.get('/payments/:id', protect, checkPermission('payments'), getPaymentById);
router.put('/payments/:id', protect, checkPermission('payments'), updatePayment);
router.delete('/payments/:id', protect, checkPermission('payments'), deletePayment);

// ============================================
// ⚠️ GENERIC ROUTES (SABSE AAKHIR MEIN)
// Ye :id wale routes hain — inko LAST mein rakho
// ============================================
router.put('/:id/change-password', protect, requireMainAdmin, changePassword);
router.get('/:id', protect, requireMainAdmin, getAdminById);
router.put('/:id', protect, requireMainAdmin, updateAdmin);
router.delete('/:id', protect, requireMainAdmin, deleteAdmin);

export default router;