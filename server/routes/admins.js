const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db/firestoreHelper');
const { requireSuperAdmin, isSuperAdminEmail } = require('../middleware/auth');

const router = express.Router();
const COL = 'users';

router.use(requireSuperAdmin);

function formatAdmin(u) {
    return {
        id: String(u._id || u.id),
        name: u.name || u.email.split('@')[0],
        email: u.email,
        role: u.role,
        isActive: u.isActive !== false,
        isSuperAdmin: isSuperAdminEmail(u.email),
        createdBy: u.createdBy || '',
        createdAt: u.createdAt
    };
}

router.get('/', async (_req, res) => {
    try {
        const users = await db.findAllByField(COL, 'role', 'admin');
        users.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
        return res.json({ admins: users.map(formatAdmin) });
    } catch (err) {
        console.error('[Admins] GET error:', err.message);
        return res.status(500).json({ error: 'Failed to load admin accounts.' });
    }
});

router.post('/', async (req, res) => {
    try {
        const name = String(req.body.name || '').trim().slice(0, 120);
        const email = String(req.body.email || '').trim().toLowerCase();
        const password = String(req.body.password || '');
        const confirmPassword = String(req.body.confirmPassword || '');

        if (name.length < 2) return res.status(400).json({ error: 'Please enter the admin full name.' });
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
        if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
        if (password !== confirmPassword) return res.status(400).json({ error: 'Passwords do not match.' });

        const existing = await db.findByField(COL, 'email', email);
        if (existing) return res.status(409).json({ error: 'An account with this email already exists.' });

        const passwordHash = await bcrypt.hash(password, 10);
        const admin = await db.createDoc(COL, {
            name, email, passwordHash, role: 'admin',
            authProvider: 'local', emailVerified: true, isActive: true,
            createdBy: req.user.email, googleId: '', avatar: '',
            resetCodeHash: '', resetCodeExpires: null
        });

        return res.status(201).json({ admin: formatAdmin(admin) });
    } catch (err) {
        console.error('[Admins] POST error:', err.message);
        return res.status(500).json({ error: 'Failed to create admin account.' });
    }
});

router.patch('/:id/status', async (req, res) => {
    try {
        const target = await db.getById(COL, req.params.id);
        if (!target || target.role !== 'admin') return res.status(404).json({ error: 'Admin account not found.' });
        if (isSuperAdminEmail(target.email)) {
            return res.status(400).json({ error: 'Cannot deactivate the primary Super Admin account.' });
        }
        const updated = await db.updateDoc(COL, target._id, { isActive: Boolean(req.body.isActive) });
        return res.json({ admin: formatAdmin(updated) });
    } catch (err) {
        return res.status(500).json({ error: 'Failed to update admin status.' });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const target = await db.getById(COL, req.params.id);
        if (!target || target.role !== 'admin') return res.status(404).json({ error: 'Admin account not found.' });
        if (isSuperAdminEmail(target.email)) {
            return res.status(400).json({ error: 'Cannot delete the primary Super Admin account.' });
        }
        await db.deleteDoc(COL, target._id);
        return res.json({ ok: true, id: req.params.id });
    } catch (err) {
        return res.status(500).json({ error: 'Failed to delete admin account.' });
    }
});

module.exports = router;
