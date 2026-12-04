// backend/controllers/authController.js
import { getJwtSecret } from '../utils/jwtSecret.js';
import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import Agent from '../models/Agent.js';
import SubUser from '../models/SubUser.js';
import { generateOTP, setOTP, otpCooldownRemaining } from '../utils/otpGenerator.js';
import { sendOTPEmail } from '../services/emailService.js';

// ============================================
// UNIFIED LOGIN — Auto-detect role by email
// ============================================
export const unifiedLogin = async (req, res) => {
    try {
        const { email, password } = req.body;

        console.log("=========================================");
        console.log("🔐 UNIFIED LOGIN REQUEST");
        console.log("📧 Email:", email);
        console.log("=========================================");

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const cleanEmail = email.toLowerCase().trim();

        // ============================================
        // 1. TRY ADMIN
        // ============================================
        const admin = await Admin.findOne({ email: cleanEmail });
        if (admin) {
            console.log("👤 Found as ADMIN");

            const isValid = await admin.comparePassword(password);
            if (!isValid) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid credentials"
                });
            }

            if (!admin.isVerified) {
                return res.status(401).json({
                    success: false,
                    message: "Account not verified. Please verify your email first."
                });
            }

            // The admin must also confirm an emailed code (same as /admin/signin).
            // No token is issued here; the client finishes at /admin/verify-login-otp.
            const waitSec = otpCooldownRemaining(admin);
            if (waitSec > 0) {
                return res.status(429).json({
                    success: false,
                    message: `Please wait ${waitSec} seconds before requesting another code.`
                });
            }

            const otp = generateOTP();
            setOTP(admin, otp, 2 * 60 * 1000);
            await admin.save();

            try {
                await sendOTPEmail(admin.email, otp, 'signin');
            } catch (emailError) {
                console.log("⚠️ Email error:", emailError.message);
            }

            return res.json({
                success: true,
                requiresOtp: true,
                message: "Verification code sent to your email",
                role: 'admin',
                email: admin.email
            });
        }

        // ============================================
        // 2. TRY SUB-USER
        // ============================================
        const subUser = await SubUser.findOne({ email: cleanEmail });
        if (subUser) {
            console.log("👤 Found as SUB-USER");

            if (!subUser.isActive) {
                return res.status(403).json({
                    success: false,
                    message: "Account is deactivated. Contact admin."
                });
            }

            const isValid = await subUser.comparePassword(password);
            if (!isValid) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid credentials"
                });
            }

            // Update login tracking
            subUser.lastLogin = new Date();
            subUser.loginCount = (subUser.loginCount || 0) + 1;
            await subUser.save();

            const token = jwt.sign(
                {
                    id: subUser._id,
                    email: subUser.email,
                    name: subUser.name,
                    role: 'sub_admin'
                },
                getJwtSecret(),
                { expiresIn: "7d" }
            );

            return res.json({
                success: true,
                message: "Login successful",
                role: 'sub-user',
                redirect: '/admin/dashboard',
                token,
                user: {
                    id: subUser._id,
                    name: subUser.name,
                    email: subUser.email,
                    role: 'sub_admin',
                    permissions: subUser.permissions || []
                }
            });
        }

        // ============================================
        // 3. TRY AGENT
        // ============================================
        const agent = await Agent.findOne({ email: cleanEmail });
        if (agent) {
            console.log("👤 Found as AGENT");

            if (!agent.isVerified) {
                return res.status(401).json({
                    success: false,
                    message: "Account not verified. Please verify your email first."
                });
            }

            if (agent.approvalStatus === 'pending') {
                return res.status(403).json({
                    success: false,
                    message: "Your account is pending admin approval. Please wait.",
                    status: 'pending'
                });
            }

            if (agent.approvalStatus === 'rejected') {
                return res.status(403).json({
                    success: false,
                    message: `Your account has been rejected. Reason: ${agent.rejectionReason || 'No reason provided'}`,
                    status: 'rejected'
                });
            }

            if (!agent.isActive) {
                return res.status(401).json({
                    success: false,
                    message: "Account is deactivated. Please contact support."
                });
            }

            const isValid = await agent.comparePassword(password);
            if (!isValid) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid credentials"
                });
            }

            agent.lastLogin = new Date();
            agent.loginCount = (agent.loginCount || 0) + 1;
            await agent.save();

            const token = jwt.sign(
                {
                    id: agent._id,
                    email: agent.email,
                    name: agent.name,
                    role: 'agent'
                },
                getJwtSecret(),
                { expiresIn: "7d" }
            );

            return res.json({
                success: true,
                message: "Login successful",
                role: 'agent',
                redirect: '/agent/dashboard',
                token,
                user: {
                    id: agent._id,
                    name: agent.name,
                    email: agent.email,
                    phone: agent.phone,
                    approvalStatus: agent.approvalStatus,
                    role: 'agent'
                }
            });
        }

        // ============================================
        // NOT FOUND
        // ============================================
        return res.status(401).json({
            success: false,
            message: "Invalid credentials"
        });

    } catch (error) {
        console.error("❌ Unified Login Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error during login",
            error: error.message
        });
    }
};