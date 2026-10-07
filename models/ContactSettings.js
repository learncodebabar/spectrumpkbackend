// backend/models/ContactSettings.js
import mongoose from "mongoose";

const contactSettingsSchema = new mongoose.Schema({
    email: {
        type: String,
        default: 'support@spectrumpk.com',
        trim: true,
        lowercase: true
    },
    whatsappNumber: {
        type: String,
        default: '',          // e.g. "923001234567"
        trim: true
    },
    whatsappMessage: {
        type: String,
        default: 'Hello! I need assistance from Spectrum PK.',
        trim: true
    },
    // Optional extras
    phoneNumber: {
        type: String,
        default: '',
        trim: true
    },
    address: {
        type: String,
        default: '',
        trim: true
    },
    updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin',
        default: null
    }
}, { timestamps: true });

const ContactSettings = mongoose.model('ContactSettings', contactSettingsSchema);
export default ContactSettings;