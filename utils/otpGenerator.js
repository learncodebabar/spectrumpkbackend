import crypto from 'crypto';

// Wrong guesses allowed per code before it is thrown away.
export const MAX_OTP_ATTEMPTS = 5;
// Minimum gap between two codes sent to the same account.
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000;

// 6-digit code from a cryptographically secure source.
export const generateOTP = () => crypto.randomInt(100000, 1000000).toString();

export const isOTPExpired = (expiryDate) => {
    if (!expiryDate) return true;
    return new Date() > new Date(expiryDate);
};

/**
 * Puts a new code on a document (Admin, Agent, OTPStore, AgentOTPStore)
 * and resets the wrong-guess counter. Caller saves the document.
 */
export const setOTP = (doc, otp, ttlMs) => {
    doc.otp = otp;
    doc.otpExpiry = new Date(Date.now() + ttlMs);
    doc.otpAttempts = 0;
    doc.otpSentAt = new Date();
};

/** Seconds the caller must still wait before another code may be sent (0 = may send). */
export const otpCooldownRemaining = (doc) => {
    if (!doc || !doc.otpSentAt) return 0;
    const waitMs = new Date(doc.otpSentAt).getTime() + OTP_RESEND_COOLDOWN_MS - Date.now();
    return waitMs > 0 ? Math.ceil(waitMs / 1000) : 0;
};

const sameCode = (a, b) => {
    const x = Buffer.from(String(a));
    const y = Buffer.from(String(b));
    return x.length === y.length && crypto.timingSafeEqual(x, y);
};

/**
 * Checks a submitted code against doc.otp, counting wrong guesses.
 * After MAX_OTP_ATTEMPTS wrong guesses the code is deleted, so it cannot be
 * brute-forced. Saves the document when it changes the counter.
 * Returns { ok: true } or { ok: false, status, message }.
 */
export const checkOTP = async (doc, submitted) => {
    const stored = doc.otp ? String(doc.otp).trim() : '';
    const received = String(submitted ?? '').trim();

    if (!stored) {
        return { ok: false, status: 400, message: 'No OTP found. Please request a new one.' };
    }

    if (isOTPExpired(doc.otpExpiry)) {
        return { ok: false, status: 400, message: 'OTP has expired. Please request a new one.' };
    }

    if ((doc.otpAttempts || 0) >= MAX_OTP_ATTEMPTS) {
        doc.otp = null;
        doc.otpExpiry = null;
        await doc.save();
        return { ok: false, status: 429, message: 'Too many wrong attempts. Please request a new code.' };
    }

    if (!sameCode(stored, received)) {
        doc.otpAttempts = (doc.otpAttempts || 0) + 1;
        const left = MAX_OTP_ATTEMPTS - doc.otpAttempts;
        if (left <= 0) {
            doc.otp = null;
            doc.otpExpiry = null;
        }
        await doc.save();
        return {
            ok: false,
            status: left <= 0 ? 429 : 400,
            message: left <= 0
                ? 'Too many wrong attempts. Please request a new code.'
                : `Invalid OTP. ${left} attempt${left === 1 ? '' : 's'} left.`
        };
    }

    return { ok: true };
};
