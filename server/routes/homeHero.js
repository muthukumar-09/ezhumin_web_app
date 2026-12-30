const express = require('express');
const crypto = require('crypto');
const db = require('../db/firestoreHelper');
const { requireAdmin } = require('../middleware/auth');
const { deleteByUrl } = require('../utils/cloudinaryHelper');

const router = express.Router();
const COL = 'homeheros';
const MAX_IMAGES = 4;
const MAX_VIDEOS = 3;

function makeHeroRouter(heroKey, label) {
    const r = express.Router();

    function buildResponse(doc) {
        const items = Array.isArray(doc?.mediaItems)
            ? [...doc.mediaItems].filter(i => i && i.url).sort((a, b) => (a.order || 0) - (b.order || 0))
            : (!doc?.useDefaultSlideshow && doc?.mediaUrl ? [{ _id: 'legacy', url: doc.mediaUrl, type: doc.mediaType === 'video' ? 'video' : 'image', order: 0 }] : []);
        const images = items.filter(i => i.type === 'image').length;
        const videos = items.filter(i => i.type === 'video').length;
        const first = items[0] || null;
        return {
            useDefaultSlideshow: items.length === 0,
            mediaUrl: first ? first.url : '',
            mediaType: first ? first.type : 'image',
            mediaItems: items,
            counts: { images, videos, total: items.length },
            limits: { maxImages: MAX_IMAGES, maxVideos: MAX_VIDEOS }
        };
    }

    r.get('/', async (_req, res) => {
        try {
            const doc = await db.getById(COL, heroKey);
            return res.json(buildResponse(doc));
        } catch (err) {
            console.error(`[${label}] GET error:`, err.message);
            return res.status(500).json({ error: `Failed to load ${label} config.` });
        }
    });

    r.post('/items', requireAdmin, async (req, res) => {
        try {
            const url = String(req.body.url || req.body.mediaUrl || '').trim();
            const type = req.body.type === 'video' || req.body.mediaType === 'video' ? 'video' : 'image';
            if (!url) return res.status(400).json({ error: 'Please upload a file or provide a valid URL.' });

            const existing = await db.getById(COL, heroKey);
            const items = Array.isArray(existing?.mediaItems) ? [...existing.mediaItems] : [];
            const currentImages = items.filter(i => i.type === 'image').length;
            const currentVideos = items.filter(i => i.type === 'video').length;
            if (type === 'image' && currentImages >= MAX_IMAGES) {
                return res.status(400).json({ code: 'IMAGE_LIMIT_REACHED', error: `Maximum ${MAX_IMAGES} images allowed` });
            }
            if (type === 'video' && currentVideos >= MAX_VIDEOS) {
                return res.status(400).json({ code: 'VIDEO_LIMIT_REACHED', error: `Maximum ${MAX_VIDEOS} videos allowed` });
            }

            items.push({ _id: crypto.randomBytes(8).toString('hex'), url, type, order: items.length });
            const saved = await db.upsertDoc(COL, heroKey, {
                key: heroKey,
                mediaItems: items,
                useDefaultSlideshow: false,
                mediaUrl: items[0].url,
                mediaType: items[0].type
            });
            return res.status(201).json(buildResponse(saved));
        } catch (err) {
            return res.status(400).json({ error: err.message || 'Failed to add banner media.' });
        }
    });

    r.put('/', requireAdmin, async (req, res) => {
        try {
            if (Array.isArray(req.body.mediaItems)) {
                const items = req.body.mediaItems
                    .filter(i => i && String(i.url || '').trim())
                    .map((i, idx) => ({ _id: i._id || crypto.randomBytes(8).toString('hex'), url: String(i.url).trim(), type: i.type === 'video' ? 'video' : 'image', order: idx }));
                if (items.filter(i => i.type === 'image').length > MAX_IMAGES) {
                    return res.status(400).json({ code: 'IMAGE_LIMIT_REACHED', error: `Maximum ${MAX_IMAGES} images allowed` });
                }
                if (items.filter(i => i.type === 'video').length > MAX_VIDEOS) {
                    return res.status(400).json({ code: 'VIDEO_LIMIT_REACHED', error: `Maximum ${MAX_VIDEOS} videos allowed` });
                }
                const saved = await db.upsertDoc(COL, heroKey, {
                    key: heroKey,
                    mediaItems: items,
                    useDefaultSlideshow: items.length === 0,
                    mediaUrl: items[0]?.url || '',
                    mediaType: items[0]?.type || 'image'
                });
                return res.json(buildResponse(saved));
            }
            return res.status(400).json({ error: 'Invalid payload.' });
        } catch (err) {
            return res.status(400).json({ error: err.message });
        }
    });

    r.delete('/items/:id', requireAdmin, async (req, res) => {
        try {
            const targetId = String(req.params.id || '').trim();
            const existing = await db.getById(COL, heroKey);
            let items = Array.isArray(existing?.mediaItems) ? [...existing.mediaItems] : [];
            const removed = [];
            if (targetId === 'legacy') {
                if (existing?.mediaUrl) removed.push({ url: existing.mediaUrl, type: existing.mediaType });
                items = [];
            } else {
                const before = items.length;
                items.forEach(i => { if (String(i._id) === targetId) removed.push(i); });
                items = items.filter(i => String(i._id) !== targetId);
                if (items.length === before) return res.status(404).json({ error: 'Banner item not found.' });
            }
            items.forEach((item, idx) => { item.order = idx; });
            const saved = await db.upsertDoc(COL, heroKey, {
                key: heroKey,
                mediaItems: items,
                useDefaultSlideshow: items.length === 0,
                mediaUrl: items[0]?.url || '',
                mediaType: items[0]?.type || 'image'
            });
            removed.forEach(r => deleteByUrl(r.url, r.type).catch(() => {}));
            return res.json(buildResponse(saved));
        } catch (err) {
            return res.status(500).json({ error: 'Failed to remove banner item.' });
        }
    });

    r.delete('/', requireAdmin, async (_req, res) => {
        try {
            const existing = await db.getById(COL, heroKey);
            const oldItems = Array.isArray(existing?.mediaItems) ? existing.mediaItems : [];
            const saved = await db.upsertDoc(COL, heroKey, {
                key: heroKey, mediaItems: [], useDefaultSlideshow: true, mediaUrl: '', mediaType: 'image'
            });
            oldItems.forEach(r => deleteByUrl(r.url, r.type).catch(() => {}));
            return res.json({ ok: true, ...buildResponse(saved) });
        } catch {
            return res.status(500).json({ error: 'Failed to reset banner.' });
        }
    });

    return r;
}

module.exports = makeHeroRouter('home_hero', 'HomeHero');
module.exports.makeHeroRouter = makeHeroRouter;
