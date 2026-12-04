// backend/routes/applicationRoutes.js
import express from 'express';
import {
    // Agent
    createApplication,
    getMyApplications,
    getApplicationById,
    deleteApplication,
    updateApplication,
    getApplicationStats,
    // Admin
    adminGetAllApplications,
    adminGetApplicationById,
    adminGetStats,
    adminUpdateApplication,
    adminDeleteApplication,
    approveApplication,
    rejectApplication,
    reviewApplication
} from '../controllers/applicationController.js';
import {
    getUniversities,
    getProgramsByUniversity
} from '../controllers/dropdownController.js';
import { protectAgent, protect as adminProtect } from '../middleware/auth.js';
import { checkPermission, requireMainAdmin } from '../middleware/subUserAuth.js';
import upload from '../middleware/upload.js';

const router = express.Router();

const applicationUpload = upload.fields([
    { name: 'idProof', maxCount: 1 },
    { name: 'marksheet', maxCount: 1 },
    { name: 'incomeCertificate', maxCount: 1 },
    { name: 'profilePhoto', maxCount: 1 },
    { name: 'previousCertificate', maxCount: 1 },
    { name: 'bankPassbook', maxCount: 1 },
    { name: 'dependentPassport1', maxCount: 1 },
    { name: 'sponsorDetails', maxCount: 1 },
    { name: 'bankStatementLetter', maxCount: 1 },
    { name: 'visaCopies', maxCount: 1 },
    { name: 'pendingDocument', maxCount: 1 },
    { name: 'visaDocument', maxCount: 1 },
    { name: 'studyContinuousLetter', maxCount: 1 },
    { name: 'dependentPassport2', maxCount: 1 },
    { name: 'transferStudents', maxCount: 1 },
    { name: 'signedCAL', maxCount: 1 },
    { name: 'paymentInvoice', maxCount: 1 },
    { name: 'applicationFeeReceipt', maxCount: 1 },
    { name: 'englishExamReceipt', maxCount: 1 },
    { name: 'internalAdmissionFee', maxCount: 1 },
    { name: 'bankCheckDraft', maxCount: 1 },
    { name: 'insuranceFee', maxCount: 1 },
    { name: 'tuitionFee', maxCount: 1 },
    { name: 'finalSignedCAL', maxCount: 1 },
    { name: 'finalPaymentInvoice', maxCount: 1 },
    { name: 'initialAdmissionPortfolio', maxCount: 1 },
    { name: 'deferralAdmissionPortfolio', maxCount: 1 }
]);

// ============================================
// AGENT ROUTES
// ============================================
router.get('/dropdowns/universities', protectAgent, getUniversities);
router.get('/dropdowns/programs/:universityId', protectAgent, getProgramsByUniversity);
router.post('/applications', protectAgent, applicationUpload, createApplication);
router.get('/applications/stats', protectAgent, getApplicationStats);
router.get('/applications', protectAgent, getMyApplications);
router.get('/applications/:id', protectAgent, getApplicationById);
router.put('/applications/:id', protectAgent, applicationUpload, updateApplication);
router.delete('/applications/:id', protectAgent, deleteApplication);

// ============================================
// ADMIN ROUTES
// ============================================
router.get('/applications/stats', adminProtect, checkPermission('applications', 'dashboard'), adminGetStats);
router.get('/applications', adminProtect, checkPermission('applications', 'dashboard', 'payments'), adminGetAllApplications);
router.get('/applications/:id', adminProtect, checkPermission('applications', 'payments'), adminGetApplicationById);
router.put('/applications/:id', adminProtect, checkPermission('applications'), applicationUpload, adminUpdateApplication);
router.delete('/applications/:id', adminProtect, checkPermission('applications'), adminDeleteApplication);
router.patch('/applications/:id/approve', adminProtect, checkPermission('applications'), approveApplication);
router.patch('/applications/:id/reject', adminProtect, checkPermission('applications'), rejectApplication);
router.patch('/applications/:id/review', adminProtect, checkPermission('applications'), reviewApplication);

export default router;