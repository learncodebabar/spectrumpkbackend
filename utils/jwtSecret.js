// backend/utils/jwtSecret.js
// Returns the JWT secret. Never falls back to a default: a missing secret
// would let anyone forge tokens with a publicly known key.
export const getJwtSecret = () => {
    const secret = process.env.JWT_SECRET;
    if (!secret || !secret.trim()) {
        throw new Error('JWT_SECRET is not set. Refusing to sign or verify tokens.');
    }
    return secret;
};
