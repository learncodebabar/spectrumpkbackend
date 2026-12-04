// backend/middleware/subUserAuth.js
import { getJwtSecret } from '../utils/jwtSecret.js';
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
                getJwtSecret()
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
// Sub-users are the only accounts with limited access. The main admin
// (Admin model) has no "sub_admin" role and passes every check.
const isSubUser = (req) => req.admin?.role === 'sub_admin';

/**
 * Allows the main admin, or a sub-user holding at least one of the given
 * page keys. Use after `protect`.
 */
export const checkPermission = (...pageKeys) => {
    return (req, res, next) => {
        if (!req.admin) {
            return res.status(401).json({ success: false, message: 'Not authorized' });
        }
        if (!isSubUser(req)) return next();

        const perms = req.admin.permissions || [];
        if (pageKeys.some(k => perms.includes(k))) return next();

        return res.status(403).json({
            success: false,
            message: `Access denied. You don't have permission for "${pageKeys[0]}"`
        });
    };
};

/** Main admin only: sub-users are refused whatever their permissions. Use after `protect`. */
export const requireMainAdmin = (req, res, next) => {
    if (!req.admin) {
        return res.status(401).json({ success: false, message: 'Not authorized' });
    }
    if (isSubUser(req)) {
        return res.status(403).json({
            success: false,
            message: 'Access denied. Only the main admin can do this.'
        });
    }
    next();
};