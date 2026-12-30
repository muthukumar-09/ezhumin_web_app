const express = require('express');
const db = require('../db/firestoreHelper');
const { requireAdmin, requireUser } = require('../middleware/auth');
const { sendAdminApplicationNotification, sendApplicantConfirmation } = require('../utils/mailer');

const router = express.Router();

const HERO_COL = 'careerheros';
const HERO_DOC_ID = 'career_hero';
const DIV_COL = 'careerdivisions';
const POST_COL = 'careerposts';
const APP_COL = 'careerapplications';

const DEFAULT_DIVISIONS = [
    { slug: 'mechanical', code: '01', name: 'Mechanical Engineering', subtitle: 'CAD, Robotics, Drone Frame', description: 'Design structural enclosures, robotic mechanisms, and UAV airframes from concept to fabrication.', skills: ['SolidWorks', 'CAD/CAM', '3D Printing', 'Robotics'], order: 1, active: true },
    { slug: 'electrical', code: '02', name: 'Electrical Engineering', subtitle: 'Power Electronics, Drives', description: 'Build efficient power conversion systems, BMS units, motor drives, and renewable energy rigs.', skills: ['Power Electronics', 'BMS', 'Motor Drives', 'Solar/Wind'], order: 2, active: true },
    { slug: 'eee', code: '03', name: 'Electrical & Electronics Engineering', subtitle: 'Embedded, PLC, Automation', description: 'Develop industrial automation panels, STM32/ESP32 firmware, and custom PCB prototypes.', skills: ['Embedded C', 'STM32', 'PLC', 'PCB Design'], order: 3, active: true },
    { slug: 'cse', code: '04', name: 'Computer Science Engineering', subtitle: 'Embedded Linux, Cloud, Web', description: 'Ship dashboards, cloud IoT pipelines, real-time telemetry platforms, and full-stack web apps.', skills: ['JavaScript', 'Python', 'Cloud IoT', 'Linux'], order: 4, active: true },
    { slug: 'aiml', code: '05', name: 'AI/ML Engineering', subtitle: 'Vision AI, Edge AI, TinyML', description: 'Train and deploy computer vision and edge intelligence models directly onto microcontrollers.', skills: ['PyTorch', 'OpenCV', 'TinyML', 'Edge AI'], order: 5, active: true },
    { slug: 'agriculture', code: '06', name: 'Agriculture Engineering', subtitle: 'Agro-IoT, Drones, Irrigation', description: 'Engineer smart irrigation controllers, soil telemetry networks, and precision agro-drone workflows.', skills: ['Agro-IoT', 'Sensors', 'Automation', 'UAV'], order: 6, active: true },
    { slug: 'aeronautical', code: '07', name: 'Aeronautical Engineering', subtitle: 'UAV Flight Systems, Avionics', description: 'Integrate flight controllers, autopilot tuning, telemetry links, and lightweight aerodynamic frames.', skills: ['ArduPilot', 'PX4', 'Avionics', 'FPV'], order: 7, active: true },
    { slug: 'biomedical', code: '08', name: 'Biomedical Engineering', subtitle: 'Patient Telemetry, Bio-Sensors', description: 'Prototype wearable health monitors, bio-signal acquisition boards, and diagnostic telemetry tools.', skills: ['Bio-Sensors', 'Signal Processing', 'BLE', 'IoT'], order: 8, active: true }
];

function serializeDoc(doc) {
    if (!doc) return null;
    const obj = { ...doc };
    obj.id = String(obj._id || obj.id);
    return obj;
}

function toStringArray(val) {
    if (Array.isArray(val)) return val.map(v => String(v).trim()).filter(Boolean);
    if (typeof val === 'string') return val.split(/\r?\n|,/).map(v => v.trim()).filter(Boolean);
    return [];
}

function sortDivisions(docs) {
    return [...docs].sort((a, b) => {
        const ordDiff = (Number(a.order) || 99) - (Number(b.order) || 99);
        if (ordDiff !== 0) return ordDiff;
        return String(a.name || '').localeCompare(String(b.name || ''));
    });
}

function sortPosts(docs) {
    return [...docs].sort((a, b) => {
        const featDiff = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
        if (featDiff !== 0) return featDiff;
        return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
    });
}

// =========================================================================
// HERO BANNER (public GET, admin PUT)
// =========================================================================
router.get('/hero', async (_req, res) => {
    try {
        const hero = await db.getById(HERO_COL, HERO_DOC_ID);
        return res.json(hero || null);
    } catch (err) {
        return res.status(500).json({ error: 'Failed to load hero config.' });
    }
});

router.put('/hero', requireAdmin, async (req, res) => {
    try {
        const payload = {
            key: HERO_DOC_ID,
            badge: String(req.body.badge || '').trim(),
            title: String(req.body.title || '').trim(),
            subtitle: String(req.body.subtitle || '').trim(),
            ctaPrimaryText: String(req.body.ctaPrimaryText || '').trim(),
            ctaPrimaryLink: String(req.body.ctaPrimaryLink || '#opportunities').trim(),
            ctaSecondaryText: String(req.body.ctaSecondaryText || '').trim(),
            ctaSecondaryLink: String(req.body.ctaSecondaryLink || '#opportunities').trim(),
            mediaUrl: String(req.body.mediaUrl || '').trim(),
            mediaType: req.body.mediaType === 'video' ? 'video' : 'image'
        };
        const doc = await db.upsertDoc(HERO_COL, HERO_DOC_ID, payload);
        return res.json(doc);
    } catch (err) {
        return res.status(400).json({ error: err.message || 'Failed to save hero config.' });
    }
});

// =========================================================================
// DIVISIONS / COMPANY STRUCTURE (public GET, admin CRUD + seed)
// =========================================================================
router.get('/divisions', async (_req, res) => {
    try {
        const docs = await db.listAll(DIV_COL);
        return res.json(sortDivisions(docs).map(serializeDoc));
    } catch (err) {
        return res.status(500).json({ error: 'Failed to load divisions.' });
    }
});

router.post('/divisions/seed', requireAdmin, async (_req, res) => {
    try {
        for (const div of DEFAULT_DIVISIONS) {
            await db.upsertDoc(DIV_COL, div.slug, div);
        }
        const docs = await db.listAll(DIV_COL);
        return res.json(sortDivisions(docs).map(serializeDoc));
    } catch (err) {
        return res.status(500).json({ error: 'Failed to seed divisions.' });
    }
});

router.post('/divisions', requireAdmin, async (req, res) => {
    try {
        const name = String(req.body.name || '').trim();
        if (!name) return res.status(400).json({ error: 'Division name is required.' });
        const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || `div-${Date.now()}`;
        const doc = await db.createDoc(DIV_COL, {
            slug,
            code: String(req.body.code || '00').trim(),
            name,
            subtitle: String(req.body.subtitle || '').trim(),
            description: String(req.body.description || '').trim(),
            skills: toStringArray(req.body.skills),
            order: Number(req.body.order) || 99,
            active: req.body.active !== false
        });
        return res.status(201).json(serializeDoc(doc));
    } catch (err) {
        return res.status(400).json({ error: err.message || 'Failed to create division.' });
    }
});

router.put('/divisions/:id', requireAdmin, async (req, res) => {
    try {
        const doc = await db.updateDoc(DIV_COL, req.params.id, {
            code: String(req.body.code || '00').trim(),
            name: String(req.body.name || '').trim(),
            subtitle: String(req.body.subtitle || '').trim(),
            description: String(req.body.description || '').trim(),
            skills: toStringArray(req.body.skills),
            order: Number(req.body.order) || 99,
            active: req.body.active !== false
        });
        if (!doc) return res.status(404).json({ error: 'Division not found.' });
        return res.json(serializeDoc(doc));
    } catch (err) {
        return res.status(400).json({ error: err.message || 'Failed to update division.' });
    }
});

router.delete('/divisions/:id', requireAdmin, async (req, res) => {
    try {
        await db.deleteDoc(DIV_COL, req.params.id);
        return res.json({ ok: true });
    } catch (err) {
        return res.status(400).json({ error: 'Failed to delete division.' });
    }
});

// =========================================================================
// CAREER POSTS (public GET, admin CRUD)
// =========================================================================
router.get('/posts', async (_req, res) => {
    try {
        const docs = await db.listAll(POST_COL);
        return res.json(sortPosts(docs).map(serializeDoc));
    } catch (err) {
        return res.status(500).json({ error: 'Failed to load career posts.' });
    }
});

router.post('/posts', requireAdmin, async (req, res) => {
    try {
        const title = String(req.body.title || '').trim();
        if (!title) return res.status(400).json({ error: 'Post title is required.' });
        const doc = await db.createDoc(POST_COL, {
            type: req.body.type,
            status: req.body.status || 'open',
            title,
            department: String(req.body.department || 'General / Multi-Disciplinary').trim(),
            mode: String(req.body.mode || 'Onsite').trim(),
            location: String(req.body.location || '').trim(),
            durationOrType: String(req.body.durationOrType || '').trim(),
            compensation: String(req.body.compensation || '').trim(),
            deadline: String(req.body.deadline || '').trim(),
            eventDateTime: String(req.body.eventDateTime || '').trim(),
            speaker: String(req.body.speaker || '').trim(),
            summary: String(req.body.summary || '').trim(),
            responsibilities: toStringArray(req.body.responsibilities),
            requirements: toStringArray(req.body.requirements),
            applyMode: req.body.applyMode || 'form',
            externalUrl: String(req.body.externalUrl || '').trim(),
            bannerUrl: String(req.body.bannerUrl || '').trim(),
            featured: Boolean(req.body.featured)
        });
        return res.status(201).json(serializeDoc(doc));
    } catch (err) {
        return res.status(400).json({ error: err.message || 'Failed to create post.' });
    }
});

router.put('/posts/:id', requireAdmin, async (req, res) => {
    try {
        const allowed = [
            'type', 'status', 'title', 'department', 'mode', 'location',
            'durationOrType', 'compensation', 'deadline', 'eventDateTime',
            'speaker', 'summary', 'responsibilities', 'requirements',
            'applyMode', 'externalUrl', 'bannerUrl', 'featured'
        ];
        const update = {};
        allowed.forEach(k => {
            if (req.body[k] !== undefined) {
                update[k] = (k === 'responsibilities' || k === 'requirements')
                    ? toStringArray(req.body[k])
                    : req.body[k];
            }
        });
        const doc = await db.updateDoc(POST_COL, req.params.id, update);
        if (!doc) return res.status(404).json({ error: 'Post not found.' });
        return res.json(serializeDoc(doc));
    } catch (err) {
        return res.status(400).json({ error: err.message || 'Failed to update post.' });
    }
});

router.delete('/posts/:id', requireAdmin, async (req, res) => {
    try {
        await db.deleteDoc(POST_COL, req.params.id);
        return res.json({ ok: true });
    } catch (err) {
        return res.status(400).json({ error: 'Failed to delete post.' });
    }
});

// =========================================================================
// CAREER APPLICATIONS (authenticated POST, admin-only GET/PATCH/DELETE)
// =========================================================================
router.post('/applications', requireUser, async (req, res) => {
    try {
        const fullName = String(req.body.fullName || req.user.name || '').trim();
        const email = String(req.body.email || req.user.email || '').trim().toLowerCase();
        const phone = String(req.body.phone || '').trim();
        const resumeUrl = String(req.body.resumeUrl || '').trim();
        const postType = ['internship', 'job', 'webinar'].includes(req.body.postType)
            ? req.body.postType
            : 'internship';

        if (fullName.length < 2) return res.status(400).json({ error: 'Full name is required.' });
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Valid email is required.' });
        if (phone.length < 7) return res.status(400).json({ error: 'Valid phone number is required.' });
        if (resumeUrl && !/^https?:\/\/.+/.test(resumeUrl)) {
            return res.status(400).json({ error: 'Resume URL must start with http:// or https://' });
        }

        const doc = await db.createDoc(APP_COL, {
            userId: req.user.sub,
            authProvider: req.user.authProvider || 'local',
            postId: String(req.body.postId || 'general').slice(0, 120),
            postTitle: String(req.body.postTitle || 'Opportunity').slice(0, 200),
            postType,
            fullName: fullName.slice(0, 120),
            email: email.slice(0, 150),
            phone: phone.slice(0, 30),
            collegeOrCompany: String(req.body.collegeOrCompany || '').trim().slice(0, 200),
            department: String(req.body.department || '').trim().slice(0, 120),
            yearOrExperience: String(req.body.yearOrExperience || '').trim().slice(0, 100),
            resumeUrl: resumeUrl.slice(0, 500),
            message: String(req.body.message || '').trim().slice(0, 2000),
            status: 'new' // always forced server-side
        });

        // Non-blocking branded email dispatch (Company/Super Admin + Applicant)
        const serialized = serializeDoc(doc);
        Promise.allSettled([
            sendAdminApplicationNotification(serialized),
            sendApplicantConfirmation(serialized)
        ]).then((results) => {
            results.forEach((r, idx) => {
                if (r.status === 'rejected') {
                    console.error(`[Mailer] Email #${idx + 1} failed:`, r.reason?.message || r.reason);
                }
            });
        });

        return res.status(201).json({ ok: true, id: String(doc._id) });
    } catch (err) {
        return res.status(400).json({ error: err.message || 'Failed to submit application.' });
    }
});

router.get('/applications', requireAdmin, async (_req, res) => {
    try {
        const docs = await db.listAll(APP_COL);
        return res.json(db.sortByDateDesc(docs, 'createdAt').map(serializeDoc));
    } catch (err) {
        return res.status(500).json({ error: 'Failed to load applications.' });
    }
});

router.patch('/applications/:id', requireAdmin, async (req, res) => {
    try {
        const status = req.body.status;
        if (!['new', 'shortlisted', 'selected', 'rejected'].includes(status)) {
            return res.status(400).json({ error: 'Invalid status value.' });
        }
        const doc = await db.updateDoc(APP_COL, req.params.id, { status });
        if (!doc) return res.status(404).json({ error: 'Application not found.' });
        return res.json(serializeDoc(doc));
    } catch (err) {
        return res.status(400).json({ error: 'Failed to update status.' });
    }
});

router.delete('/applications/:id', requireAdmin, async (req, res) => {
    try {
        await db.deleteDoc(APP_COL, req.params.id);
        return res.json({ ok: true });
    } catch (err) {
        return res.status(400).json({ error: 'Failed to delete application.' });
    }
});

module.exports = router;
