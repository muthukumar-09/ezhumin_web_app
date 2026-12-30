const jwt = require('jsonwebtoken');
const db = require('../db/firestoreHelper');

function getSuperAdminEmail() {
    return (process.env.SUPER_ADMIN_EMAIL || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
}

function isSuperAdminEmail(email) {
    const target = getSuperAdminEmail();
    return Boolean(target && String(email || '').trim().toLowerCase() === target);
}

function extractToken(req) {
    const header = req.headers.authorization || '';
    return header.startsWith('Bearer ') ? header.slice(7).trim() : '';
}

function requireUser(req, res, next) {
    const token = extractToken(req);
    if (!token) return res.status(401).json({ error: 'Please sign in to continue.' });
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (!decoded || !decoded.sub) return res.status(401).json({ error: 'Invalid session. Please sign in again.' });
        req.user = decoded;
        return next();
    } catch {
        return res.status(401).json({ error: 'Session expired. Please sign in again.' });
    }
}

async function requireAdmin(req, res, next) {
    const token = extractToken(req);
    if (!token) return res.status(401).json({ error: 'Authentication required.' });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (!decoded || decoded.role !== 'admin') return res.status(403).json({ error: 'Admin access denied.' });

        if (decoded.sub && decoded.sub !== 'verify-admin' && decoded.sub !== 'super-verify') {
            const dbUser = await db.getById('users', decoded.sub);
            if (!dbUser || dbUser.role !== 'admin') {
                return res.status(403).json({ error: 'Admin account not found.' });
            }
            if (dbUser.isActive === false) {
                return res.status(403).json({ error: 'This admin account has been deactivated.' });
            }
            decoded.email = dbUser.email;
        }

        decoded.isSuperAdmin = isSuperAdminEmail(decoded.email);
        req.user = decoded;
        return next();
    } catch {
        return res.status(401).json({ error: 'Invalid or expired token.' });
    }
}

async function requireSuperAdmin(req, res, next) {
    return requireAdmin(req, res, () => {
        if (!req.user || !req.user.isSuperAdmin) {
            return res.status(403).json({ error: 'Only the Super Admin can manage admin accounts.' });
        }
        return next();
    });
}

module.exports = { requireUser, requireAdmin, requireSuperAdmin, getSuperAdminEmail, isSuperAdminEmail };
