// backend/controllers/subUserController.js
import { getJwtSecret } from '../utils/jwtSecret.js';
import SubUser from '../models/SubUser.js';
import jwt from 'jsonwebtoken';
import { AVAILABLE_PAGES } from '../utils/permissions.js';

// ============================================
// 1. CREATE SUB-USER (Admin only)
// ============================================
export const createSubUser = async (req, res) => {
    try {
        const { name, email, password, confirmPassword, permissions } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Name, email and password are required'
            });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'Passwords do not match'
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 6 characters'
            });
        }

        const existing = await SubUser.findOne({ email: email.toLowerCase() });
        if (existing) {
            return res.status(400).json({
                success: false,
                message: 'Email already registered'
            });
        }

        // Parse permissions (array or JSON string)
        let perms = [];
        try {
            perms = typeof permissions === 'string' ? JSON.parse(permissions) : (permissions || []);
        } catch {
            perms = [];
        }

        // Filter valid permissions
        const validPerms = perms.filter(p => AVAILABLE_PAGES.some(ap => ap.key === p));

        const subUser = await SubUser.create({
            name: name.trim(),
            email: email.toLowerCase().trim(),
            password,
            permissions: validPerms,
            createdBy: req.admin?._id || null,
            isActive: true
        });

        res.status(201).json({
            success: true,
            message: 'Sub-user created successfully',
            user: {
                id: subUser._id,
                name: subUser.name,
                email: subUser.email,
                permissions: subUser.permissions,
                isActive: subUser.isActive,
                createdAt: subUser.createdAt
            }
        });

    } catch (error) {
        console.error('❌ Create SubUser Error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// ============================================
// 2. GET ALL SUB-USERS
// ============================================
export const getAllSubUsers = async (req, res) => {
    try {
        const users = await SubUser.find()
            .select('-password')
            .populate('createdBy', 'name email')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            count: users.length,
            users
        });
    } catch (error) {
        console.error('❌ Get SubUsers Error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// ============================================
// 3. GET SINGLE SUB-USER
// ============================================
export const getSubUserById = async (req, res) => {
    try {
        const user = await SubUser.findById(req.params.id).select('-password');
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        res.json({ success: true, user });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ============================================
// 4. UPDATE SUB-USER (name, permissions, isActive)
// ============================================
export const updateSubUser = async (req, res) => {
    try {
        const { name, permissions, isActive, newPassword } = req.body;

        const user = await SubUser.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        if (name) user.name = name.trim();

        if (permissions !== undefined) {
            let perms = [];
            try {
                perms = typeof permissions === 'string' ? JSON.parse(permissions) : permissions;
            } catch {
                perms = [];
            }
            user.permissions = perms.filter(p => AVAILABLE_PAGES.some(ap => ap.key === p));
        }

        if (isActive !== undefined) {
            user.isActive = isActive === true || isActive === 'true';
        }

        if (newPassword) {
            if (newPassword.length < 6) {
                return res.status(400).json({
                    success: false,
                    message: 'Password must be at least 6 characters'
                });
            }
            user.password = newPassword;
        }

        await user.save();

        res.json({
            success: true,
            message: 'Sub-user updated successfully',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                permissions: user.permissions,
                isActive: user.isActive
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ============================================
// 5. DELETE SUB-USER
// ============================================
export const deleteSubUser = async (req, res) => {
    try {
        const user = await SubUser.findByIdAndDelete(req.params.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        res.json({ success: true, message: 'Sub-user deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ============================================
// 6. SUB-USER LOGIN
// ============================================
export const subUserLogin = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email and password required'
            });
        }

        const user = await SubUser.findOne({ email: email.toLowerCase() });
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: 'Account is deactivated. Contact admin.'
            });
        }

        const isValid = await user.comparePassword(password);
        if (!isValid) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        user.lastLogin = new Date();
        user.loginCount = (user.loginCount || 0) + 1;
        await user.save();

        const token = jwt.sign(
            {
                id: user._id,
                email: user.email,
                name: user.name,
                role: 'sub_admin',
                permissions: user.permissions
            },
            getJwtSecret(),
            { expiresIn: '7d' }
        );

        res.json({
            success: true,
            message: 'Login successful',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: 'sub_admin',
                permissions: user.permissions
            }
        });
    } catch (error) {
        console.error('❌ SubUser Login Error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// ============================================
// 7. GET AVAILABLE PAGES (for checkbox list)
// ============================================
export const getAvailablePages = async (req, res) => {
    res.json({
        success: true,
        pages: AVAILABLE_PAGES
    });
};