// backend/middleware/auth.js
import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";
import Agent from "../models/Agent.js";
import SubUser from "../models/SubUser.js";

// ============================================
// 1. ADMIN + SUB-USER AUTHENTICATION MIDDLEWARE
// ============================================
export const protect = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];

            const decoded = jwt.verify(
                token,
                process.env.JWT_SECRET || "your_jwt_secret_key_here"
            );

            // ⭐ Try ADMIN first
            let admin = await Admin.findById(decoded.id)
                .select('-password -otp -otpExpiry');

            // ⭐ If not found, try SUB-USER
            if (!admin) {
                const subUser = await SubUser.findById(decoded.id).select('-password');

                if (subUser) {
                    admin = {
                        _id: subUser._id,
                        id: subUser._id,
                        name: subUser.name,
                        email: subUser.email,
                        role: 'sub_admin',
                        permissions: subUser.permissions || [],
                        isActive: subUser.isActive
                    };
                }
            }

            if (!admin) {
                return res.status(401).json({
                    success: false,
                    message: 'User not found'
                });
            }

            if (admin.isActive === false) {
                return res.status(401).json({
                    success: false,
                    message: 'Account is deactivated'
                });
            }

            req.admin = admin;
            next();

        } catch (error) {
            console.error('❌ Auth Error:', error);

            if (error.name === 'TokenExpiredError') {
                return res.status(401).json({
                    success: false,
                    message: 'Token expired. Please login again.'
                });
            }

            return res.status(401).json({
                success: false,
                message: 'Not authorized, token failed'
            });
        }
    }

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Not authorized, no token provided'
        });
    }
};

// ============================================
// 2. AGENT AUTHENTICATION MIDDLEWARE
// ============================================
export const protectAgent = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];

            const decoded = jwt.verify(
                token,
                process.env.JWT_SECRET || "your_jwt_secret_key_here"
            );

            const agent = await Agent.findById(decoded.id)
                .select('-password -otp -otpExpiry -resetToken -resetTokenExpiry');

            if (!agent) {
                return res.status(401).json({
                    success: false,
                    message: 'Agent not found'
                });
            }

            if (!agent.isActive) {
                return res.status(401).json({
                    success: false,
                    message: 'Account is deactivated. Please contact support.'
                });
            }

            if (!agent.isVerified) {
                return res.status(401).json({
                    success: false,
                    message: 'Account not verified. Please verify your email first.'
                });
            }

            req.agent = agent;
            next();

        } catch (error) {
            console.error('❌ Agent Auth Error:', error);

            if (error.name === 'TokenExpiredError') {
                return res.status(401).json({
                    success: false,
                    message: 'Token expired. Please login again.'
                });
            }

            return res.status(401).json({
                success: false,
                message: 'Not authorized, token failed'
            });
        }
    }

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Not authorized, no token provided'
        });
    }
};

// ============================================
// 3. AUTHENTICATE TOKEN
// ============================================
export const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Access denied. No token provided."
        });
    }

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET || "your_jwt_secret_key_here"
        );
        req.admin = decoded;
        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(403).json({
                success: false,
                message: "Token has expired. Please sign in again."
            });
        }
        return res.status(403).json({
            success: false,
            message: "Invalid token."
        });
    }
};

// ============================================
// 4. SUPER ADMIN MIDDLEWARE
// ============================================
export const isSuperAdmin = (req, res, next) => {
    if (req.admin && req.admin.role === 'super_admin') {
        next();
    } else {
        return res.status(403).json({
            success: false,
            message: "Access denied. Super admin privileges required."
        });
    }
};

// ============================================
// 5. ADMIN MIDDLEWARE
// ============================================
export const isAdmin = (req, res, next) => {
    if (req.admin && (req.admin.role === 'admin' || req.admin.role === 'super_admin')) {
        next();
    } else {
        return res.status(403).json({
            success: false,
            message: "Access denied. Admin privileges required."
        });
    }
};

// ============================================
// 6. CHECK OWNER OR ADMIN
// ============================================
export const isOwnerOrAdmin = (req, res, next) => {
    const userId = req.params.id || req.body.userId;

    if (req.admin && (req.admin.role === 'super_admin' || req.admin.role === 'admin')) {
        next();
    } else if (req.admin && req.admin.id === userId) {
        next();
    } else {
        return res.status(403).json({
            success: false,
            message: "Access denied. You can only access your own data."
        });
    }
};

// ============================================
// 7. CHECK AGENT OR ADMIN
// ============================================
export const isAgentOrAdmin = (req, res, next) => {
    if (req.agent || (req.admin && (req.admin.role === 'admin' || req.admin.role === 'super_admin'))) {
        next();
    } else {
        return res.status(403).json({
            success: false,
            message: "Access denied. Agent or admin privileges required."
        });
    }
};

// ============================================
// 8. MULTI-ROLE AUTH
// ============================================
export const authenticate = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(
                token,
                process.env.JWT_SECRET || "your_jwt_secret_key_here"
            );

            // Check if user is admin
            const admin = await Admin.findById(decoded.id);
            if (admin) {
                req.admin = admin;
                req.userType = 'admin';
                return next();
            }

            // Check if user is agent
            const agent = await Agent.findById(decoded.id);
            if (agent) {
                req.agent = agent;
                req.userType = 'agent';
                return next();
            }

            return res.status(401).json({
                success: false,
                message: 'User not found'
            });

        } catch (error) {
            console.error('❌ Auth Error:', error);
            return res.status(401).json({
                success: false,
                message: 'Not authorized, token failed'
            });
        }
    }

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Not authorized, no token'
        });
    }
};