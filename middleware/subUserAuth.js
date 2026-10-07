// backend/middleware/subUserAuth.js
import jwt from 'jsonwebtoken';
import SubUser from '../models/SubUser.js';

// ============================================
// SUB-USER AUTH MIDDLEWARE
// ============================================
export const protectSubUser = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(
                token,
                process.env.JWT_SECRET || 'your_jwt_secret_key_here'
            );

            const user = await SubUser.findById(decoded.id).select('-password');
            if (!user) {
                return res.status(401).json({ success: false, message: 'User not found' });
            }

            if (!user.isActive) {
                return res.status(401).json({
                    success: false,
                    message: 'Account is deactivated'
                });
            }

            req.subUser = user;
            req.admin = { id: user._id, role: 'sub_admin', permissions: user.permissions };
            next();
        } catch (error) {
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

// ============================================
// PERMISSION CHECK
// ============================================
export const checkPermission = (pageKey) => {
    return (req, res, next) => {
        // Super admin (from Admin model) always has access
        if (req.admin?.role === 'super_admin') return next();

        const perms = req.admin?.permissions || [];
        if (perms.includes(pageKey)) return next();

        return res.status(403).json({
            success: false,
            message: `Access denied. You don't have permission for "${pageKey}"`
        });
    };
};