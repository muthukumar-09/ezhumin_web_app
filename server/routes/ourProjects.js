const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const db = require('../db/firestoreHelper');
const { requireAdmin } = require('../middleware/auth');
const { deleteByUrl } = require('../utils/cloudinaryHelper');

const router = express.Router();
const COL = 'showcaseprojects';

function isAdminRequest(req) {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) return false;
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        return Boolean(decoded && decoded.role === 'admin');
    } catch {
        return false;
    }
}

function makeSlug(text) {
    return String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70) || `project-${Date.now()}`;
}

async function ensureUniqueSlug(base, excludeId = null) {
    const all = await db.listAll(COL);
    const taken = new Set(all.filter(p => String(p._id) !== String(excludeId)).map(p => p.slug));
    let candidate = makeSlug(base);
    let n = 1;
    while (taken.has(candidate)) {
        n += 1;
        candidate = `${makeSlug(base)}-${n}`;
    }
    return candidate;
}

function parseTechList(input) {
    if (Array.isArray(input)) return input.map(s => String(s || '').trim()).filter(Boolean).slice(0, 20);
    return String(input || '').split(',').map(s => s.trim()).filter(Boolean).slice(0, 20);
}

router.get('/', async (req, res) => {
    try {
        const showAll = req.query.all === 'true' && isAdminRequest(req);
        let projects = await db.listAll(COL);
        if (!showAll) projects = projects.filter(p => p.status === 'published');
        projects.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (a.order || 0) - (b.order || 0) || new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        return res.json({ projects });
    } catch (err) {
        console.error('[OurProjects] GET error:', err.message);
        return res.status(500).json({ error: 'Failed to load projects.' });
    }
});

router.get('/:idOrSlug', async (req, res) => {
    try {
        const val = String(req.params.idOrSlug || '').trim();
        let doc = await db.getById(COL, val);
        if (!doc) doc = await db.findByField(COL, 'slug', val);
        if (!doc) return res.status(404).json({ error: 'Project not found.' });
        if (doc.status !== 'published' && !isAdminRequest(req)) return res.status(404).json({ error: 'Project not found.' });
        return res.json(doc);
    } catch {
        return res.status(500).json({ error: 'Failed to load project.' });
    }
});

router.post('/', requireAdmin, async (req, res) => {
    try {
        const title = String(req.body.title || '').trim();
        if (!title) return res.status(400).json({ error: 'Project title is required.' });
        const slug = await ensureUniqueSlug(req.body.slug || title);
        const media = Array.isArray(req.body.media)
            ? req.body.media.filter(m => m && m.url).map((m, idx) => ({
                _id: m._id || crypto.randomBytes(8).toString('hex'),
                url: String(m.url).trim(),
                type: m.type === 'video' ? 'video' : 'image',
                caption: String(m.caption || '').trim().slice(0, 200),
                order: idx
            }))
            : [];

        const doc = await db.createDoc(COL, {
            slug, title,
            category: String(req.body.category || 'Embedded Systems').trim(),
            summary: String(req.body.summary || '').trim(),
            explanation: String(req.body.explanation || '').trim(),
            technologies: parseTechList(req.body.technologies),
            clientOrDomain: String(req.body.clientOrDomain || '').trim(),
            status: req.body.status === 'draft' ? 'draft' : 'published',
            featured: Boolean(req.body.featured),
            order: Number.isFinite(Number(req.body.order)) ? Number(req.body.order) : 0,
            media,
            updatedBy: req.user.email
        });
        return res.status(201).json(doc);
    } catch (err) {
        return res.status(400).json({ error: err.message || 'Failed to create project.' });
    }
});

router.put('/:id', requireAdmin, async (req, res) => {
    try {
        const existing = await db.getById(COL, req.params.id);
        if (!existing) return res.status(404).json({ error: 'Project not found.' });
        const patch = { updatedBy: req.user.email };
        if (req.body.title !== undefined) {
            const t = String(req.body.title || '').trim();
            if (!t) return res.status(400).json({ error: 'Project title cannot be empty.' });
            patch.title = t;
        }
        if (req.body.slug !== undefined && String(req.body.slug).trim()) {
            patch.slug = await ensureUniqueSlug(req.body.slug, existing._id);
        }
        if (req.body.category !== undefined) patch.category = String(req.body.category || 'Embedded Systems').trim();
        if (req.body.summary !== undefined) patch.summary = String(req.body.summary || '').trim();
        if (req.body.explanation !== undefined) patch.explanation = String(req.body.explanation || '').trim();
        if (req.body.technologies !== undefined) patch.technologies = parseTechList(req.body.technologies);
        if (req.body.clientOrDomain !== undefined) patch.clientOrDomain = String(req.body.clientOrDomain || '').trim();
        if (req.body.status !== undefined) patch.status = req.body.status === 'draft' ? 'draft' : 'published';
        if (req.body.featured !== undefined) patch.featured = Boolean(req.body.featured);
        if (req.body.order !== undefined && Number.isFinite(Number(req.body.order))) patch.order = Number(req.body.order);

        const updated = await db.updateDoc(COL, req.params.id, patch);
        return res.json(updated);
    } catch (err) {
        return res.status(400).json({ error: err.message || 'Failed to update project.' });
    }
});

router.delete('/:id', requireAdmin, async (req, res) => {
    try {
        const existing = await db.getById(COL, req.params.id);
        const ok = await db.deleteDoc(COL, req.params.id);
        if (!ok) return res.status(404).json({ error: 'Project not found.' });
        if (Array.isArray(existing?.media)) {
            existing.media.forEach(m => deleteByUrl(m.url, m.type).catch(() => {}));
        }
        return res.json({ ok: true, id: req.params.id });
    } catch {
        return res.status(500).json({ error: 'Failed to delete project.' });
    }
});

router.post('/:id/media', requireAdmin, async (req, res) => {
    try {
        const doc = await db.getById(COL, req.params.id);
        if (!doc) return res.status(404).json({ error: 'Project not found.' });
        const url = String(req.body.url || '').trim();
        if (!url) return res.status(400).json({ error: 'Media URL is required.' });
        const media = Array.isArray(doc.media) ? [...doc.media] : [];
        media.push({
            _id: crypto.randomBytes(8).toString('hex'),
            url,
            type: req.body.type === 'video' ? 'video' : 'image',
            caption: String(req.body.caption || '').trim().slice(0, 200),
            order: media.length
        });
        const updated = await db.updateDoc(COL, req.params.id, { media, updatedBy: req.user.email });
        return res.status(201).json(updated);
    } catch (err) {
        return res.status(400).json({ error: err.message });
    }
});

router.put('/:id/media/:mediaId', requireAdmin, async (req, res) => {
    try {
        const doc = await db.getById(COL, req.params.id);
        if (!doc) return res.status(404).json({ error: 'Project not found.' });
        const media = Array.isArray(doc.media) ? [...doc.media] : [];
        const item = media.find(m => String(m._id) === String(req.params.mediaId));
        if (!item) return res.status(404).json({ error: 'Media item not found.' });
        let oldUrl = null;
        let oldType = item.type;
        if (req.body.url !== undefined) {
            const url = String(req.body.url || '').trim();
            if (!url) return res.status(400).json({ error: 'Replacement media URL cannot be empty.' });
            if (item.url && item.url !== url) oldUrl = item.url;
            item.url = url;
        }
        if (req.body.type !== undefined) item.type = req.body.type === 'video' ? 'video' : 'image';
        if (req.body.caption !== undefined) item.caption = String(req.body.caption || '').trim().slice(0, 200);
        const updated = await db.updateDoc(COL, req.params.id, { media, updatedBy: req.user.email });
        if (oldUrl) deleteByUrl(oldUrl, oldType).catch(() => {});
        return res.json(updated);
    } catch (err) {
        return res.status(400).json({ error: err.message });
    }
});

router.delete('/:id/media/:mediaId', requireAdmin, async (req, res) => {
    try {
        const doc = await db.getById(COL, req.params.id);
        if (!doc) return res.status(404).json({ error: 'Project not found.' });
        const prev = Array.isArray(doc.media) ? doc.media : [];
        const removed = prev.find(m => String(m._id) === String(req.params.mediaId));
        const media = prev.filter(m => String(m._id) !== String(req.params.mediaId));
        if (media.length === prev.length) return res.status(404).json({ error: 'Media item not found.' });
        media.forEach((m, idx) => { m.order = idx; });
        const updated = await db.updateDoc(COL, req.params.id, { media, updatedBy: req.user.email });
        if (removed) deleteByUrl(removed.url, removed.type).catch(() => {});
        return res.json(updated);
    } catch {
        return res.status(500).json({ error: 'Failed to delete project media.' });
    }
});

module.exports = router;
