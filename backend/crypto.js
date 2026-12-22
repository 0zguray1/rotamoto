// Developed by 0zguray
const crypto = require('crypto');

const SCRYPT_PREFIX = 'scrypt';

function hashPasswordScrypt(plainText) {
    if (!plainText || typeof plainText !== 'string') {
        throw new Error('Password must be a non-empty string');
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(plainText, salt, 64).toString('hex');
    return `${SCRYPT_PREFIX}$${salt}$${derived}`;
}

function sha256Hex(plainText) {
    return crypto.createHash('sha256').update(String(plainText || ''), 'utf8').digest('hex');
}

function verifyPasswordHash(plainText, storedHash) {
    if (!plainText || !storedHash || typeof storedHash !== 'string') {
        return { valid: false, needsUpgrade: false };
    }
    if (storedHash.startsWith(`${SCRYPT_PREFIX}$`)) {
        const parts = storedHash.split('$');
        if (parts.length !== 3) return { valid: false, needsUpgrade: false };
        const [, salt, hexHash] = parts;
        const derivedBuf = crypto.scryptSync(plainText, salt, 64);
        const storedBuf = Buffer.from(hexHash, 'hex');
        if (derivedBuf.length !== storedBuf.length) {
            return { valid: false, needsUpgrade: false };
        }
        return {
            valid: crypto.timingSafeEqual(derivedBuf, storedBuf),
            needsUpgrade: false
        };
    }

    // Legacy 64-char SHA-256 fallback (auto-upgraded to scrypt on successful login)
    if (/^[a-f0-9]{64}$/i.test(storedHash)) {
        const candidate = Buffer.from(sha256Hex(plainText), 'hex');
        const expected = Buffer.from(storedHash.toLowerCase(), 'hex');
        if (candidate.length !== expected.length) {
            return { valid: false, needsUpgrade: false };
        }
        const ok = crypto.timingSafeEqual(candidate, expected);
        return { valid: ok, needsUpgrade: ok };
    }

    return { valid: false, needsUpgrade: false };
}

function createSessionToken() {
    return crypto.randomBytes(32).toString('hex');
}

function hashSessionToken(token) {
    return sha256Hex(token);
}

function parseCookies(req) {
    const header = (req && req.headers && req.headers.cookie) || '';
    const map = {};
    header.split(';').forEach(pair => {
        const idx = pair.indexOf('=');
        if (idx === -1) return;
        const k = pair.slice(0, idx).trim();
        const v = pair.slice(idx + 1).trim();
        if (k) {
            try {
                map[k] = decodeURIComponent(v);
            } catch {
                map[k] = v;
            }
        }
    });
    return map;
}

function serializeSessionCookie(token, maxAgeSeconds, isSecure) {
    const parts = [
        `rotamoto_sid=${encodeURIComponent(token)}`,
        'Path=/',
        'HttpOnly',
        'SameSite=Lax',
        `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`
    ];
    if (isSecure) parts.push('Secure');
    return parts.join('; ');
}

module.exports = {
    hashPasswordScrypt,
    verifyPasswordHash,
    createSessionToken,
    hashSessionToken,
    parseCookies,
    serializeSessionCookie
};
