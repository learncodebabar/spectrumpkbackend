// backend/routes/paymentRoutes.js
import express from 'express';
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
import { protect as adminProtect } from '../middleware/auth.js';
import { checkPermission, requireMainAdmin } from '../middleware/subUserAuth.js';

const router = express.Router();

// ============================================
// PAYMENT ROUTES
// ============================================

// Stats & Reports (specific first)
router.get('/stats', adminProtect, checkPermission('payments', 'dashboard'), getPaymentStats);
router.get('/daily-report', adminProtect, checkPermission('payments'), getDailyReport);
router.get('/agent/:agentId/summary', adminProtect, checkPermission('payments'), getAgentPaymentSummary);

// CRUD
router.post('/', adminProtect, checkPermission('payments'), createPayment);
router.get('/', adminProtect, checkPermission('payments'), getAllPayments);
router.get('/:id', adminProtect, checkPermission('payments'), getPaymentById);
router.put('/:id', adminProtect, checkPermission('payments'), updatePayment);
router.delete('/:id', adminProtect, checkPermission('payments'), deletePayment);

export default router;