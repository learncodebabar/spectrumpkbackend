// backend/controllers/certificateSettingsController.js
import CertificateSettings from '../models/CertificateSettings.js';
import { safeFileName } from '../utils/safeUpload.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ⭐ DEFAULT ASSETS — agar admin ne kuch upload nahi kiya
const DEFAULT_LOGO_PATH = '/uploads/defaults/logomain.png';
const DEFAULT_SIGNATURE_PATH = '/uploads/defaults/1.png';

// ============================================
// HELPER — Get or create default settings
// ============================================
const getOrCreateSettings = async () => {
    let settings = await CertificateSettings.findOne();
    if (!settings) {
        settings = await CertificateSettings.create({});
    }
    return settings;
};

// ============================================
// HELPER — Resolve Logo URL (custom OR default)
// ============================================
const resolveLogoUrl = (settings) => {
    if (settings.logoUrl) return settings.logoUrl;
    if (settings.logo) {
        const clean = settings.logo.replace(/\\/g, '/');
        return clean.startsWith('/') ? clean : `/${clean}`;
    }
    return DEFAULT_LOGO_PATH;   // ⭐ fallback
};

// ============================================
// HELPER — Resolve Signature URL (custom OR default)
// ============================================
const resolveSignatureUrl = (settings) => {
    if (settings.signatureImage) {
        const clean = settings.signatureImage.replace(/\\/g, '/');
        return clean.startsWith('/') ? clean : `/${clean}`;
    }
    return DEFAULT_SIGNATURE_PATH;   // ⭐ fallback
};

// ============================================
// GET SETTINGS (Admin)
// ============================================
export const getSettings = async (req, res) => {
    try {
        const settings = await getOrCreateSettings();

        const isDefaultLogo = !settings.logo && !settings.logoUrl;
        const isDefaultSignature = !settings.signatureImage;

        res.json({
            success: true,
            settings: {
                _id: settings._id,
                orgName: settings.orgName,
                orgTagline: settings.orgTagline,

                // ⭐ Resolved logo (custom ya default)
                logo: resolveLogoUrl(settings),
                logoSource: isDefaultLogo ? 'default' : (settings.logoSource || 'upload'),
                isDefaultLogo,

                certificateTitle: settings.certificateTitle,
                certifyText: settings.certifyText,
                description: settings.description,
                validityYears: settings.validityYears,
                sealText: settings.sealText,
                sealSubText: settings.sealSubText,
                sealColor: settings.sealColor,
                signatoryName: settings.signatoryName,
                signatoryRole: settings.signatoryRole,

                // ⭐ Resolved signature (custom ya default)
                signatureImage: resolveSignatureUrl(settings),
                isDefaultSignature,

                footerNote: settings.footerNote,
                borderTheme: settings.borderTheme,
                updatedAt: settings.updatedAt
            }
        });
    } catch (error) {
        console.error('❌ Get Certificate Settings Error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// ============================================
// UPDATE SETTINGS (Admin)
// ============================================
export const updateSettings = async (req, res) => {
    try {
        const settings = await getOrCreateSettings();

        const allowedFields = [
            'orgName', 'orgTagline',
            'certificateTitle', 'certifyText', 'description',
            'validityYears',
            'sealText', 'sealSubText', 'sealColor',
            'signatoryName', 'signatoryRole',
            'footerNote', 'borderTheme'
        ];

        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                settings[field] = req.body[field];
            }
        });

        // ===== LOGO HANDLING =====
        if (req.files && req.files.logo && req.files.logo[0]) {
            // New upload
            const file = req.files.logo[0];
            const uploadDir = path.join(__dirname, '../uploads/certificate');
            if (!fs.existsSync(uploadDir)) {
                fs.mkdirSync(uploadDir, { recursive: true });
            }
            const fileName = safeFileName('logo', file);
            fs.writeFileSync(path.join(uploadDir, fileName), file.buffer);

            settings.logo = `/uploads/certificate/${fileName}`;
            settings.logoPublicId = fileName;
            settings.logoUrl = '';
            settings.logoSource = 'upload';
        } else if (req.body.logoUrl !== undefined && req.body.logoUrl.trim()) {
            // URL provided
            settings.logoUrl = req.body.logoUrl.trim();
            settings.logo = '';
            settings.logoPublicId = '';
            settings.logoSource = 'url';
        } else if (req.body.logoUrl === '') {
            // ⭐ RESET — clear custom, default wapas aayega
            settings.logo = '';
            settings.logoUrl = '';
            settings.logoPublicId = '';
            settings.logoSource = 'none';
        }

        // ===== SIGNATURE HANDLING =====
        if (req.files && req.files.signatureImage && req.files.signatureImage[0]) {
            const file = req.files.signatureImage[0];
            const uploadDir = path.join(__dirname, '../uploads/certificate');
            if (!fs.existsSync(uploadDir)) {
                fs.mkdirSync(uploadDir, { recursive: true });
            }
            const fileName = safeFileName('signature', file);
            fs.writeFileSync(path.join(uploadDir, fileName), file.buffer);

            settings.signatureImage = `/uploads/certificate/${fileName}`;
        } else if (req.body.resetSignature === 'true') {
            // ⭐ RESET — clear custom, default wapas aayega
            settings.signatureImage = '';
        }

        if (req.admin?.id) {
            settings.updatedBy = req.admin.id;
        }

        await settings.save();

        // Return same shape as getSettings
        const isDefaultLogo = !settings.logo && !settings.logoUrl;
        const isDefaultSignature = !settings.signatureImage;

        res.json({
            success: true,
            message: 'Certificate settings updated successfully',
            settings: {
                ...settings.toObject(),
                logo: resolveLogoUrl(settings),
                signatureImage: resolveSignatureUrl(settings),
                isDefaultLogo,
                isDefaultSignature
            }
        });

    } catch (error) {
        console.error('❌ Update Certificate Settings Error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// ============================================
// GET PUBLIC SETTINGS (Agent ko dikhane ke liye)
// ============================================
export const getPublicSettings = async (req, res) => {
    try {
        const settings = await getOrCreateSettings();

        res.json({
            success: true,
            settings: {
                orgName: settings.orgName,
                orgTagline: settings.orgTagline,
                logo: resolveLogoUrl(settings),               // ⭐ default included
                certificateTitle: settings.certificateTitle,
                certifyText: settings.certifyText,
                description: settings.description,
                validityYears: settings.validityYears,
                sealText: settings.sealText,
                sealSubText: settings.sealSubText,
                sealColor: settings.sealColor,
                signatoryName: settings.signatoryName,
                signatoryRole: settings.signatoryRole,
                signatureImage: resolveSignatureUrl(settings), // ⭐ default included
                footerNote: settings.footerNote,
                borderTheme: settings.borderTheme
            }
        });
    } catch (error) {
        console.error('❌ Get Public Certificate Settings Error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};