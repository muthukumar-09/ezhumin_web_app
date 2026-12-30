const express = require('express');
const db = require('../db/firestoreHelper');
const { requireAdmin } = require('../middleware/auth');
const { deleteByUrl } = require('../utils/cloudinaryHelper');

const router = express.Router();
const COL = 'projects';

router.get('/', async (_req, res) => {
    try {
        const docs = db.sortByDateDesc(await db.listAll(COL), 'updatedAt');
        const projects = docs.filter(d => !d.deleted);
        const deletedIds = docs.filter(d => d.deleted).map(d => d.id);
        return res.json({ projects, deletedIds });
    } catch (err) {
        console.error('[Projects] GET error:', err.message);
        return res.status(500).json({ error: 'Failed to load projects.' });
    }
});

router.post('/', requireAdmin, async (req, res) => {
    try {
        const id = String(req.body.id || `proj-${Date.now()}`).trim();
        const title = String(req.body.title || '').trim();
        if (!title) return res.status(400).json({ error: 'Project title is required.' });

        const payload = {
            id,
            title,
            description: String(req.body.description || '').trim(),
            category: String(req.body.category || 'embedded').trim(),
            tag: String(req.body.tag || 'PROJECT').trim(),
            mediaUrl: String(req.body.mediaUrl || '').trim(),
            mediaType: req.body.mediaType === 'video' ? 'video' : 'image',
            uploadedBy: req.user.email,
            deleted: false
        };

        const doc = await db.upsertDoc(COL, id, payload);
        return res.status(201).json(doc);
    } catch (err) {
        console.error('[Projects] POST error:', err.message);
        return res.status(500).json({ error: 'Failed to save project.' });
    }
});

router.put('/:id', requireAdmin, async (req, res) => {
    try {
        const id = String(req.params.id).trim();
        const existing = await db.getById(COL, id);
        const update = { id, uploadedBy: req.user.email, deleted: false };
        if (req.body.title !== undefined) update.title = String(req.body.title).trim();
        if (req.body.description !== undefined) update.description = String(req.body.description).trim();
        if (req.body.category !== undefined) update.category = String(req.body.category).trim();
        if (req.body.tag !== undefined) update.tag = String(req.body.tag).trim();
        if (req.body.mediaUrl !== undefined) update.mediaUrl = String(req.body.mediaUrl).trim();
        if (req.body.mediaType !== undefined) update.mediaType = req.body.mediaType === 'video' ? 'video' : 'image';

        const doc = await db.upsertDoc(COL, id, update);
        if (existing?.mediaUrl && update.mediaUrl && existing.mediaUrl !== update.mediaUrl) {
            deleteByUrl(existing.mediaUrl, existing.mediaType).catch(() => {});
        }
        return res.json(doc);
    } catch (err) {
        console.error('[Projects] PUT error:', err.message);
        return res.status(500).json({ error: 'Failed to update project.' });
    }
});

router.delete('/:id', requireAdmin, async (req, res) => {
    try {
        const id = String(req.params.id).trim();
        const existing = await db.getById(COL, id);
        await db.upsertDoc(COL, id, { id, title: id, deleted: true, uploadedBy: req.user.email });
        if (existing?.mediaUrl) {
            deleteByUrl(existing.mediaUrl, existing.mediaType).catch(() => {});
        }
        return res.json({ ok: true, id });
    } catch (err) {
        console.error('[Projects] DELETE error:', err.message);
        return res.status(500).json({ error: 'Failed to delete project.' });
    }
});

module.exports = router;
