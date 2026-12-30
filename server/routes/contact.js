const express = require('express');
const db = require('../db/firestoreHelper');
const { requireAdmin } = require('../middleware/auth');
const { sendContactInquiryNotification } = require('../utils/mailer');

const router = express.Router();
const COL = 'contactinquiries';

router.post('/', async (req, res) => {
    try {
        const phone = String(req.body.phone || '').trim();
        const whatsapp = String(req.body.whatsapp || '').trim();
        const email = String(req.body.email || '').trim().toLowerCase();
        const message = String(req.body.message || '').trim();

        if (phone.length < 7) return res.status(400).json({ error: 'Please enter a valid phone number.' });
        if (whatsapp.length < 7) return res.status(400).json({ error: 'Please enter a valid WhatsApp number.' });
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
        if (message.length < 5) return res.status(400).json({ error: 'Please enter a brief description of your inquiry.' });

        const doc = await db.createDoc(COL, {
            phone: phone.slice(0, 30),
            whatsapp: whatsapp.slice(0, 30),
            email: email.slice(0, 150),
            message: message.slice(0, 3000),
            status: 'new'
        });

        sendContactInquiryNotification(doc).catch((err) => {
            console.error('[Mailer] Contact inquiry email failed:', err.message);
        });

        return res.status(201).json({ ok: true, id: doc.id });
    } catch (err) {
        console.error('[Contact] POST error:', err.message);
        return res.status(400).json({ error: err.message || 'Could not submit inquiry.' });
    }
});

router.get('/', requireAdmin, async (_req, res) => {
    try {
        const docs = db.sortByDateDesc(await db.listAll(COL), 'createdAt');
        return res.json(docs);
    } catch {
        return res.status(500).json({ error: 'Failed to load contact inquiries.' });
    }
});

router.patch('/:id', requireAdmin, async (req, res) => {
    try {
        const status = req.body.status;
        if (!['new', 'contacted', 'resolved'].includes(status)) {
            return res.status(400).json({ error: 'Invalid status value.' });
        }
        const doc = await db.updateDoc(COL, req.params.id, { status });
        if (!doc) return res.status(404).json({ error: 'Inquiry not found.' });
        return res.json(doc);
    } catch {
        return res.status(400).json({ error: 'Failed to update inquiry.' });
    }
});

router.delete('/:id', requireAdmin, async (req, res) => {
    try {
        await db.deleteDoc(COL, req.params.id);
        return res.json({ ok: true });
    } catch {
        return res.status(400).json({ error: 'Failed to delete inquiry.' });
    }
});

module.exports = router;
