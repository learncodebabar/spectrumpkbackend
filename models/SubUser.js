// backend/models/SubUser.js
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const subUserSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true,
        minlength: 6
    },

    // ⭐ Permissions — konsay pages ka access hai
    permissions: {
        type: [String],
        default: []
    },

    // Konsay admin ne banaya
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin',
        default: null
    },

    isActive: {
        type: Boolean,
        default: true
    },

    lastLogin: {
        type: Date,
        default: null
    },

    loginCount: {
        type: Number,
        default: 0
    }

}, { timestamps: true });

// Hash password before save
subUserSchema.pre('save', async function() {
    if (this.isModified('password')) {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
    }
});

// Compare password
subUserSchema.methods.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

const SubUser = mongoose.model('SubUser', subUserSchema);
export default SubUser;