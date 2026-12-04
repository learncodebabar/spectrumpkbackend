import { getJwtSecret } from '../utils/jwtSecret.js';
import Admin from "../models/Admin.js";
import OTPStore from "../models/OTPStore.js";
import jwt from "jsonwebtoken";
import { generateOTP, setOTP, checkOTP, otpCooldownRemaining } from "../utils/otpGenerator.js";
import { sendOTPEmail,sendPasswordResetOTPEmail } from "../services/emailService.js";

// ============================================
// 1. SIGN UP
// ============================================
export const signUp = async (req, res) => {
    try {
        const { name, email, password, confirmPassword } = req.body;

        console.log("📝 Signup request:", { name, email });

        if (!name || !email || !password || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        if (name.trim().length < 3) {
            return res.status(400).json({
                success: false,
                message: "Name must be at least 3 characters"
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters"
            });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "Passwords do not match"
            });
        }

        const existingAdmin = await Admin.findOne({ email: email.toLowerCase() });
        if (existingAdmin) {
            return res.status(400).json({
                success: false,
                message: "Admin already exists with this email"
            });
        }

        const adminCount = await Admin.countDocuments();
        if (adminCount >= 1) {
            return res.status(400).json({
                success: false,
                message: "Only one admin account is allowed"
            });
        }

        const pending = await OTPStore.findOne({ email: email.toLowerCase() });
        const waitSec = otpCooldownRemaining(pending);
        if (waitSec > 0) {
            return res.status(429).json({
                success: false,
                message: `Please wait ${waitSec} seconds before requesting another code.`
            });
        }

        const otp = generateOTP();
        const otpExpiry = new Date(Date.now() + 2 * 60 * 1000);

        await OTPStore.findOneAndUpdate(
            { email: email.toLowerCase() },
            {
                email: email.toLowerCase(),
                name: name.trim(),
                password: password,
                otp: otp,
                otpExpiry: otpExpiry,
                otpAttempts: 0,
                otpSentAt: new Date()
            },
            { upsert: true, new: true }
        );

        try {
            await sendOTPEmail(email, otp, 'signup');
            console.log("✅ OTP email sent");
        } catch (emailError) {
            console.log("⚠️ Email error:", emailError.message);
        }

        res.status(201).json({
            success: true,
            message: "Verification code sent to your email",
            email: email
        });

    } catch (error) {
        console.error("❌ SignUp Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error during signup",
            error: error.message
        });
    }
};

// ============================================
// 2. VERIFY SIGNUP OTP
// ============================================
export const verifySignUpOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;

        console.log("🔐 Verify Signup OTP:", { email });

        if (!email || !otp) {
            return res.status(400).json({
                success: false,
                message: "Email and OTP are required"
            });
        }

        const tempData = await OTPStore.findOne({ email: email.toLowerCase() });
        
        if (!tempData) {
            return res.status(404).json({
                success: false,
                message: "No OTP found. Please sign up again."
            });
        }

        const check = await checkOTP(tempData, otp);
        if (!check.ok) {
            return res.status(check.status).json({ success: false, message: check.message });
        }

        // Re-check the one-admin rule: two sign-ups may have been pending at once.
        if (await Admin.countDocuments() >= 1) {
            await OTPStore.deleteOne({ email: email.toLowerCase() });
            return res.status(400).json({
                success: false,
                message: "Only one admin account is allowed"
            });
        }

        const admin = new Admin({
            name: tempData.name,
            email: tempData.email,
            password: tempData.password,
            isVerified: true
        });

        await admin.save();
        await OTPStore.deleteOne({ email: email.toLowerCase() });

        const token = jwt.sign(
            {
                id: admin._id,
                email: admin.email,
                name: admin.name
            },
            getJwtSecret(),
            { expiresIn: "7d" }
        );

        res.json({
            success: true,
            message: "Account verified and created!",
            token,
            admin: {
                id: admin._id,
                name: admin.name,
                email: admin.email,
                isVerified: admin.isVerified,
                createdAt: admin.createdAt
            }
        });

    } catch (error) {
        console.error("❌ Verify Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
};

// ============================================
// 3. RESEND OTP
// ============================================
export const resendOTP = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Email is required"
            });
        }

        const tempData = await OTPStore.findOne({ email: email.toLowerCase() });
        if (!tempData) {
            return res.status(404).json({
                success: false,
                message: "No OTP found. Please sign up again."
            });
        }

        const waitSec = otpCooldownRemaining(tempData);
        if (waitSec > 0) {
            return res.status(429).json({
                success: false,
                message: `Please wait ${waitSec} seconds before requesting another code.`
            });
        }

        const otp = generateOTP();
        setOTP(tempData, otp, 2 * 60 * 1000);
        await tempData.save();

        try {
            await sendOTPEmail(email, otp, 'signup');
        } catch (emailError) {
            console.log("⚠️ Email error:", emailError.message);
        }

        res.json({
            success: true,
            message: "New verification code sent to your email"
        });

    } catch (error) {
        console.error("❌ Resend OTP Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
};

// ============================================
// 4. SIGN IN
// ============================================
export const signIn = async (req, res) => {
    try {
        const { email, password } = req.body;

        console.log("🔐 Signin request:", { email });

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const admin = await Admin.findOne({ email: email.toLowerCase() });
        
        if (!admin) {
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

        const isPasswordValid = await admin.comparePassword(password);
        
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid credentials"
            });
        }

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
            await sendOTPEmail(email, otp, 'signin');
            console.log("✅ OTP email sent");
        } catch (emailError) {
            console.log("⚠️ Email error:", emailError.message);
        }

        res.json({
            success: true,
            message: "Verification code sent to your email",
            email: admin.email
        });

    } catch (error) {
        console.error("❌ SignIn Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error during signin",
            error: error.message
        });
    }
};

// ============================================
// 5. VERIFY LOGIN OTP - FIXED
// ============================================
export const verifyLoginOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;

        console.log("=========================================");
        console.log("🔐 VERIFY LOGIN OTP ENDPOINT CALLED");
        console.log("=========================================");
        console.log("📧 Email:", email);
        console.log("=========================================");

        if (!email || !otp) {
            return res.status(400).json({
                success: false,
                message: "Email and OTP are required"
            });
        }

        const admin = await Admin.findOne({ email: email.toLowerCase() });
        
        if (!admin) {
            console.log("❌ Admin not found");
            return res.status(404).json({
                success: false,
                message: "Admin not found"
            });
        }

        const check = await checkOTP(admin, otp);
        if (!check.ok) {
            return res.status(check.status).json({ success: false, message: check.message });
        }

        console.log("✅ OTP Verified Successfully!");

        admin.otp = null;
        admin.otpExpiry = null;
        admin.otpAttempts = 0;
        admin.lastLogin = new Date();
        await admin.save();
        console.log("✅ OTP cleared from admin");

        const token = jwt.sign(
            {
                id: admin._id,
                email: admin.email,
                name: admin.name
            },
            getJwtSecret(),
            { expiresIn: "7d" }
        );

        console.log("✅ Login successful!");
        console.log("=========================================");

        res.json({
            success: true,
            message: "Login successful!",
            token,
            admin: {
                id: admin._id,
                name: admin.name,
                email: admin.email,
                isVerified: admin.isVerified,
                lastLogin: admin.lastLogin
            }
        });

    } catch (error) {
        console.error("❌ Verify Login OTP Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error during login verification",
            error: error.message
        });
    }
};

// ============================================
// 6. GET CURRENT ADMIN
// ============================================
export const getCurrentAdmin = async (req, res) => {
    try {
        const admin = await Admin.findById(req.admin.id)
            .select("-password -otp -otpExpiry");

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: "Admin not found"
            });
        }

        res.json({
            success: true,
            admin
        });

    } catch (error) {
        console.error("❌ GetCurrentAdmin Error:", error);
        res.status(500).json({
            success: false,
            message: "Error fetching admin profile",
            error: error.message
        });
    }
};

// ============================================
// 7. GET ALL ADMINS
// ============================================
export const getAllAdmins = async (req, res) => {
    try {
        const admins = await Admin.find()
            .select("-password -otp -otpExpiry")
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            count: admins.length,
            admins
        });

    } catch (error) {
        console.error("❌ GetAllAdmins Error:", error);
        res.status(500).json({
            success: false,
            message: "Error fetching admins",
            error: error.message
        });
    }
};

// ============================================
// 8. GET ADMIN BY ID
// ============================================
export const getAdminById = async (req, res) => {
    try {
        const { id } = req.params;

        const admin = await Admin.findById(id)
            .select("-password -otp -otpExpiry");

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: "Admin not found"
            });
        }

        res.json({
            success: true,
            admin
        });

    } catch (error) {
        console.error("❌ GetAdminById Error:", error);
        res.status(500).json({
            success: false,
            message: "Error fetching admin",
            error: error.message
        });
    }
};

// ============================================
// 9. UPDATE ADMIN
// ============================================
export const updateAdmin = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, password } = req.body;

        // An admin may only change their own account.
        if (String(req.admin._id || req.admin.id) !== String(id)) {
            return res.status(403).json({
                success: false,
                message: "You can only update your own account"
            });
        }

        // Password changes must go through /:id/change-password, which checks the current password.
        if (password) {
            return res.status(400).json({
                success: false,
                message: "Use the change password form to change your password"
            });
        }

        const admin = await Admin.findById(id);
        if (!admin) {
            return res.status(404).json({
                success: false,
                message: "Admin not found"
            });
        }

        if (name) admin.name = name.trim();

        if (email) {
            const existingAdmin = await Admin.findOne({
                email: email.toLowerCase(),
                _id: { $ne: id }
            });
            if (existingAdmin) {
                return res.status(400).json({
                    success: false,
                    message: "Email already in use by another admin"
                });
            }
            admin.email = email.toLowerCase().trim();
        }

        await admin.save();

        res.json({
            success: true,
            message: "Admin updated successfully",
            admin: {
                id: admin._id,
                name: admin.name,
                email: admin.email,
                isVerified: admin.isVerified,
                updatedAt: admin.updatedAt
            }
        });

    } catch (error) {
        console.error("❌ UpdateAdmin Error:", error);
        res.status(500).json({
            success: false,
            message: "Error updating admin",
            error: error.message
        });
    }
};

// ============================================
// 10. DELETE ADMIN
// ============================================
export const deleteAdmin = async (req, res) => {
    try {
        const { id } = req.params;

        if (req.admin && req.admin.id === id) {
            return res.status(400).json({
                success: false,
                message: "You cannot delete your own account"
            });
        }

        const admin = await Admin.findByIdAndDelete(id);
        if (!admin) {
            return res.status(404).json({
                success: false,
                message: "Admin not found"
            });
        }

        res.json({
            success: true,
            message: "Admin deleted successfully",
            admin: {
                id: admin._id,
                name: admin.name,
                email: admin.email
            }
        });

    } catch (error) {
        console.error("❌ DeleteAdmin Error:", error);
        res.status(500).json({
            success: false,
            message: "Error deleting admin",
            error: error.message
        });
    }
};

// ============================================
// 11. CHANGE PASSWORD
// ============================================
export const changePassword = async (req, res) => {
    try {
        const { id } = req.params;
        const { currentPassword, newPassword, confirmNewPassword } = req.body;

        // An admin may only change their own account.
        if (String(req.admin._id || req.admin.id) !== String(id)) {
            return res.status(403).json({
                success: false,
                message: "You can only change the password of your own account"
            });
        }

        if (!currentPassword || !newPassword || !confirmNewPassword) {
            return res.status(400).json({
                success: false,
                message: "All password fields are required"
            });
        }

        if (newPassword !== confirmNewPassword) {
            return res.status(400).json({
                success: false,
                message: "New passwords do not match"
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: "New password must be at least 6 characters"
            });
        }

        const admin = await Admin.findById(id);
        if (!admin) {
            return res.status(404).json({
                success: false,
                message: "Admin not found"
            });
        }

        const isPasswordValid = await admin.comparePassword(currentPassword);
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Current password is incorrect"
            });
        }

        admin.password = newPassword;
        await admin.save();

        res.json({
            success: true,
            message: "Password changed successfully"
        });

    } catch (error) {
        console.error("❌ ChangePassword Error:", error);
        res.status(500).json({
            success: false,
            message: "Error changing password",
            error: error.message
        });
    }
};

// ============================================
// 12. FORGOT PASSWORD
// ============================================
// ============================================
// 12. FORGOT PASSWORD — Step 1: Send OTP
// ============================================
export const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        console.log("=========================================");
        console.log("🔐 FORGOT PASSWORD REQUEST");
        console.log("=========================================");
        console.log("📧 Email:", email);
        console.log("=========================================");

        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Email is required"
            });
        }

        // Check if admin exists
        const admin = await Admin.findOne({ email: email.toLowerCase() });
        if (!admin) {
            return res.status(404).json({
                success: false,
                message: "No admin found with this email"
            });
        }

        const waitSec = otpCooldownRemaining(admin);
        if (waitSec > 0) {
            return res.status(429).json({
                success: false,
                message: `Please wait ${waitSec} seconds before requesting another code.`
            });
        }

        // Generate OTP (10 minutes expiry for password reset)
        const otp = generateOTP();
        setOTP(admin, otp, 10 * 60 * 1000);
        await admin.save();
        console.log("✅ OTP saved to admin");

        // Send OTP email
        try {
            await sendPasswordResetOTPEmail(admin.email, otp, admin.name);
            console.log("✅ Password reset OTP email sent");
        } catch (emailError) {
            console.log("⚠️ Email error:", emailError.message);
        }

        res.json({
            success: true,
            message: "OTP sent to your email. Please check your inbox.",
            email: admin.email
        });

    } catch (error) {
        console.error("❌ ForgotPassword Error:", error);
        res.status(500).json({
            success: false,
            message: "Error processing forgot password request",
            error: error.message
        });
    }
};
// ============================================
// 13. VERIFY RESET OTP — Step 2: Verify OTP
// ============================================
export const verifyResetOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;

        console.log("=========================================");
        console.log("🔐 VERIFY RESET OTP");
        console.log("=========================================");
        console.log("📧 Email:", email);
        console.log("=========================================");

        if (!email || !otp) {
            return res.status(400).json({
                success: false,
                message: "Email and OTP are required"
            });
        }

        const admin = await Admin.findOne({ email: email.toLowerCase() });

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: "Admin not found"
            });
        }

        const check = await checkOTP(admin, otp);
        if (!check.ok) {
            return res.status(check.status).json({ success: false, message: check.message });
        }

        console.log("✅ Reset OTP Verified Successfully!");

        // Don't clear OTP here — will be cleared after password reset

        res.json({
            success: true,
            message: "OTP verified successfully! You can now reset your password."
        });

    } catch (error) {
        console.error("❌ Verify Reset OTP Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error during OTP verification",
            error: error.message
        });
    }
};
// ============================================
// 14. RESET PASSWORD — Step 3: Set New Password
// ============================================
export const resetPassword = async (req, res) => {
    try {
        const { email, otp, newPassword, confirmNewPassword } = req.body;

        console.log("=========================================");
        console.log("🔐 RESET PASSWORD REQUEST");
        console.log("=========================================");
        console.log("📧 Email:", email);
        console.log("=========================================");

        if (!email || !otp || !newPassword || !confirmNewPassword) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        if (newPassword !== confirmNewPassword) {
            return res.status(400).json({
                success: false,
                message: "Passwords do not match"
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters"
            });
        }

        const admin = await Admin.findOne({ email: email.toLowerCase() });

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: "Admin not found"
            });
        }

        // Verify OTP again (wrong guesses here count too)
        const check = await checkOTP(admin, otp);
        if (!check.ok) {
            return res.status(check.status).json({ success: false, message: check.message });
        }

        // Update password (will be hashed by pre-save hook)
        admin.password = newPassword;
        admin.otp = null;
        admin.otpExpiry = null;
        admin.otpAttempts = 0;
        admin.resetToken = null;
        admin.resetTokenExpiry = null;
        await admin.save();

        console.log("✅ Password reset successfully for:", admin.email);

        res.json({
            success: true,
            message: "Password reset successfully! You can now login with your new password."
        });

    } catch (error) {
        console.error("❌ ResetPassword Error:", error);
        res.status(500).json({
            success: false,
            message: "Error resetting password",
            error: error.message
        });
    }
};