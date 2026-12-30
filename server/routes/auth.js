const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { OAuth2Client } = require('google-auth-library');
const db = require('../db/firestoreHelper');
const { requireUser, isSuperAdminEmail } = require('../middleware/auth');
const { sendPasswordResetEmail } = require('../utils/mailer');

const router = express.Router();
const COL = 'users';

function issueToken(user) {
    return jwt.sign(
        {
            sub: String(user._id || user.id),
            email: user.email,
            name: user.name || '',
            role: user.role,
            authProvider: user.authProvider || 'local'
        },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
    );
}

function publicUser(user) {
    return {
        id: String(user._id || user.id),
        name: user.name || user.email.split('@')[0],
        email: user.email,
        role: user.role,
        isActive: user.isActive !== false,
        isSuperAdmin: user.role === 'admin' && isSuperAdminEmail(user.email),
        avatar: user.avatar || '',
        authProvider: user.authProvider || 'local',
        emailVerified: Boolean(user.emailVerified)
    };
}

router.get('/config', (_req, res) => {
    return res.json({ googleClientId: (process.env.GOOGLE_CLIENT_ID || '').trim() });
});

router.post('/register', async (req, res) => {
    try {
        const name = String(req.body.name || '').trim().slice(0, 120);
        const email = String(req.body.email || '').trim().toLowerCase();
        const password = String(req.body.password || '');

        if (name.length < 2) return res.status(400).json({ error: 'Please enter your full name.' });
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
        if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });

        const existing = await db.findByField(COL, 'email', email);
        if (existing) return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });

        const passwordHash = await bcrypt.hash(password, 10);
        const user = await db.createDoc(COL, {
            name, email, passwordHash, role: 'candidate',
            authProvider: 'local', emailVerified: false, isActive: true,
            googleId: '', avatar: '', resetCodeHash: '', resetCodeExpires: null
        });

        return res.status(201).json({ token: issueToken(user), user: publicUser(user) });
    } catch (err) {
        console.error('[Auth] Register error:', err.message);
        return res.status(500).json({ error: 'Registration failed.' });
    }
});

router.post('/google', async (req, res) => {
    try {
        const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
        if (!clientId) {
            return res.status(503).json({ error: 'Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID to .env and restart the server.' });
        }
        const credential = String(req.body.credential || '').trim();
        if (!credential) return res.status(400).json({ error: 'Missing Google credential token.' });

        const oauthClient = new OAuth2Client(clientId);
        const ticket = await oauthClient.verifyIdToken({ idToken: credential, audience: clientId });
        const payload = ticket.getPayload();
        if (!payload || !payload.email || !payload.email_verified) {
            return res.status(401).json({ error: 'Google email verification failed.' });
        }

        const email = payload.email.toLowerCase();
        let user = await db.findByField(COL, 'email', email);
        if (!user) {
            user = await db.createDoc(COL, {
                name: payload.name || email.split('@')[0],
                email,
                googleId: payload.sub || '',
                avatar: payload.picture || '',
                authProvider: 'google',
                emailVerified: true,
                role: 'candidate',
                isActive: true,
                passwordHash: '',
                resetCodeHash: '',
                resetCodeExpires: null
            });
        } else {
            user = await db.updateDoc(COL, user._id, {
                googleId: user.googleId || payload.sub || '',
                avatar: payload.picture || user.avatar || '',
                name: user.name || payload.name || '',
                emailVerified: true
            });
        }

        return res.json({ token: issueToken(user), user: publicUser(user) });
    } catch (err) {
        console.error('[Auth] Google verify error:', err.message);
        return res.status(401).json({ error: 'Could not verify Google account. Please try again.' });
    }
});

router.post('/login', async (req, res) => {
    try {
        const email = String(req.body.email || '').trim().toLowerCase();
        const password = String(req.body.password || '');
        if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });

        const user = await db.findByField(COL, 'email', email);
        if (!user) return res.status(401).json({ error: 'Invalid email or password.' });
        if (!user.passwordHash) {
            return res.status(401).json({ error: 'This account uses Google Sign-In. Please click "Continue with Google".' });
        }

        const match = await bcrypt.compare(password, user.passwordHash);
        if (!match) return res.status(401).json({ error: 'Invalid email or password.' });
        if (user.isActive === false) {
            return res.status(403).json({ error: 'Your admin account has been deactivated. Contact the Super Admin.' });
        }

        return res.json({ token: issueToken(user), user: publicUser(user) });
    } catch (err) {
        console.error('[Auth] Login error:', err.message);
        return res.status(500).json({ error: 'Login failed.' });
    }
});

router.post('/forgot-password', async (req, res) => {
    try {
        const email = String(req.body.email || '').trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });

        const user = await db.findByField(COL, 'email', email);
        if (!user) return res.json({ ok: true, message: 'If that email is registered, a 6-digit reset code has been sent.' });

        const code = String(crypto.randomInt(100000, 999999));
        const resetCodeHash = await bcrypt.hash(code, 10);
        const resetCodeExpires = new Date(Date.now() + 15 * 60 * 1000).toISOString();
        await db.updateDoc(COL, user._id, { resetCodeHash, resetCodeExpires });

        await sendPasswordResetEmail(user.email, user.name, code);
        return res.json({ ok: true, message: 'A 6-digit reset code has been sent to your email.' });
    } catch (err) {
        console.error('[Auth] Forgot password error:', err.message);
        return res.status(500).json({ error: 'Could not send reset email. Please try again.' });
    }
});

router.post('/reset-password', async (req, res) => {
    try {
        const email = String(req.body.email || '').trim().toLowerCase();
        const code = String(req.body.code || '').trim();
        const newPassword = String(req.body.newPassword || '');

        if (!email || !/^\d{6}$/.test(code)) return res.status(400).json({ error: 'Enter your email and the 6-digit code from your inbox.' });
        if (newPassword.length < 6) return res.status(400).json({ error: 'New password must be at least 6 characters.' });

        const user = await db.findByField(COL, 'email', email);
        if (!user || !user.resetCodeHash || !user.resetCodeExpires) {
            return res.status(400).json({ error: 'Invalid or expired reset code. Please request a new one.' });
        }
        if (new Date(user.resetCodeExpires).getTime() < Date.now()) {
            return res.status(400).json({ error: 'Reset code expired. Please request a new one.' });
        }

        const ok = await bcrypt.compare(code, user.resetCodeHash);
        if (!ok) return res.status(400).json({ error: 'Incorrect reset code. Please check your email.' });

        const passwordHash = await bcrypt.hash(newPassword, 10);
        await db.updateDoc(COL, user._id, { passwordHash, resetCodeHash: '', resetCodeExpires: null });
        return res.json({ ok: true, message: 'Password updated! You can now log in with your new password.' });
    } catch (err) {
        console.error('[Auth] Reset password error:', err.message);
        return res.status(500).json({ error: 'Password reset failed.' });
    }
});

router.get('/me', requireUser, async (req, res) => {
    try {
        const user = await db.getById(COL, req.user.sub);
        if (!user) return res.status(401).json({ error: 'User no longer exists.' });
        if (user.isActive === false) return res.status(403).json({ error: 'Account has been deactivated.' });
        return res.json({ user: publicUser(user) });
    } catch {
        return res.status(401).json({ error: 'Invalid session.' });
    }
});

module.exports = router;
