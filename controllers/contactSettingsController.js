// backend/controllers/contactSettingsController.js
import ContactSettings from '../models/ContactSettings.js';

// ============================================
// HELPER — Get or create
// ============================================
const getOrCreate = async () => {
    let settings = await ContactSettings.findOne();
    if (!settings) {
        settings = await ContactSettings.create({});
    }
    return settings;
};

// ============================================
// GET (Admin)
// ============================================
export const getContactSettings = async (req, res) => {
    try {
        const settings = await getOrCreate();
        res.json({ success: true, settings });
    } catch (error) {
        console.error('❌ Get Contact Settings Error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// ============================================
// UPDATE (Admin)
// ============================================
export const updateContactSettings = async (req, res) => {
    try {
        const settings = await getOrCreate();

        const allowedFields = [
            'email',
            'whatsappNumber',
            'whatsappMessage',
            'phoneNumber',
            'address'
        ];

        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                settings[field] = String(req.body[field]).trim();
            }
        });

        if (req.admin?.id) {
            settings.updatedBy = req.admin.id;
        }

        await settings.save();

        res.json({
            success: true,
            message: 'Contact settings updated successfully',
            settings
        });

    } catch (error) {
        console.error('❌ Update Contact Settings Error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// ============================================
// GET PUBLIC (Agent, Sub-User)
// ============================================
export const getPublicContactSettings = async (req, res) => {
    try {
        const settings = await getOrCreate();

        res.json({
            success: true,
            settings: {
                email: settings.email || '',
                whatsappNumber: settings.whatsappNumber || '',
                whatsappMessage: settings.whatsappMessage || '',
                phoneNumber: settings.phoneNumber || '',
                address: settings.address || ''
            }
        });
    } catch (error) {
        console.error('❌ Get Public Contact Settings Error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};