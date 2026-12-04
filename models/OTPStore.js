import mongoose from "mongoose";

const otpStoreSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        lowercase: true,
        trim: true,
        unique: true
    },
    name: {
        type: String,
        required: true
    },
    password: {
        type: String,
        required: true
    },
    otp: {
        type: String,
        default: null
    },
    otpExpiry: {
        type: Date,
        default: null
    },
    otpAttempts: { type: Number, default: 0 },   // wrong guesses on the current code
    otpSentAt: { type: Date, default: null },     // for the resend cooldown
    createdAt: {
        type: Date,
        default: Date.now,
        expires: 300 // 5 minutes me auto delete
    }
});

const OTPStore = mongoose.model('OTPStore', otpStoreSchema);
export default OTPStore;