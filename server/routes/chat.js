const express = require('express');
const jwt = require('jsonwebtoken');
const db = require('../db/firestoreHelper');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

const CHAT_COL = 'chatlogs';
const POST_COL = 'careerposts';
const DIV_COL = 'careerdivisions';
const PROJECT_COL = 'projects';

const GUEST_MAX_QUESTIONS = 3;
const USER_MAX_PER_HOUR = 20;
const USER_MAX_PER_DAY = 50;
const COOLDOWN_MS = 2000;
const REFUSAL_TEXT = 'Please ask only questions related to Ezhumin Technologies. 😊';

function cleanFriendlyText(text) {
    return String(text || '')
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/__(.*?)__/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\*\*/g, '')
        .replace(/^\s{0,3}#{1,6}\s+/gm, '')
        .replace(/^\s*\*\s+/gm, '• ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

// In-memory cooldown tracker (user/guest -> last timestamp)
const lastMessageMap = new Map();

function getOptionalUser(req) {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) return null;
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        return decoded && decoded.sub ? decoded : null;
    } catch {
        return null;
    }
}

function getClientIp(req) {
    const fwd = req.headers['x-forwarded-for'];
    if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim();
    return req.socket?.remoteAddress || 'unknown';
}

async function buildCompanyContext() {
    let postsText = 'No open career posts currently listed in the database.';
    let divisionsText = '';
    let projectsText = '';

    try {
        const [allPosts, allDivisions, allProjects] = await Promise.all([
            db.listAll(POST_COL),
            db.listAll(DIV_COL),
            db.listAll(PROJECT_COL)
        ]);

        const posts = [...allPosts]
            .sort((a, b) => {
                const fDiff = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
                if (fDiff !== 0) return fDiff;
                return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
            })
            .slice(0, 30);

        const divisions = allDivisions
            .filter(d => d.active !== false)
            .sort((a, b) => (Number(a.order) || 99) - (Number(b.order) || 99));

        const projects = allProjects
            .filter(p => p.deleted !== true)
            .slice(0, 20);

        if (posts.length > 0) {
            postsText = posts.map(p => {
                const bits = [
                    `[${(p.type || 'post').toUpperCase()} | ${(p.status || 'open').toUpperCase()}] ${p.title}`,
                    p.department ? `Dept: ${p.department}` : '',
                    p.mode ? `Mode: ${p.mode}` : '',
                    p.location ? `Location: ${p.location}` : '',
                    p.durationOrType ? `Duration/Type: ${p.durationOrType}` : '',
                    p.compensation ? `Compensation/Fee: ${p.compensation}` : '',
                    p.deadline ? `Deadline: ${p.deadline}` : '',
                    p.eventDateTime ? `Schedule: ${p.eventDateTime}` : '',
                    p.speaker ? `Speaker: ${p.speaker}` : '',
                    p.summary ? `Summary: ${p.summary}` : ''
                ].filter(Boolean);
                return '- ' + bits.join(' | ');
            }).join('\n');
        }

        if (divisions.length > 0) {
            divisionsText = divisions.map(d => `- ${d.code} ${d.name}: ${d.subtitle || ''} (${(d.skills || []).join(', ')})`).join('\n');
        }

        if (projects.length > 0) {
            projectsText = projects.map(p => `- ${p.title} (${p.category}): ${p.description || ''}`).join('\n');
        }
    } catch (err) {
        console.warn('[Chat] Context DB read warning:', err.message);
    }

    return `
COMPANY: EZHUMIN TECHNOLOGIES
TAGLINE: Rising With Tech
CORE FOCUS: Technology Education + Engineering Solutions (Embedded Project & Product Solutions for engineering students, institutions, and industries).

CONTACT DETAILS (EXACT — DO NOT MODIFY):
- Direct Phone: +91 74181 59864 | +91 63812 42809
- HQ Address: 198, Main Road, Chettimandapam, Kumbakonam - 612001
- Email Inquiries: ezhumintech@gmail.com
- Website Pages: Home (/), About (/#what-we-do), Domains (/domains), Our Projects (/#our-projects), Solutions (/#project-solutions), Career (/career), Contact (/#contact)

CORE SERVICES:
- Technology Education (Embedded Systems, IoT, Robotics, Drone Technology, Mechanical Design, STEM)
- Project Solutions (3rd and final year engineering project development & technical guidance for Mechanical, ECE, EEE, CSE)
- Industrial Solutions (Embedded, IoT, prototype & product engineering)
- Workshops, Inplant Training (IPT), and Internships for colleges & students

7 TECHNOLOGY DOMAINS (/domains):
01. Mechanical Design — 3D CAD Modeling, SolidWorks, Mechanical Assemblies, Product Design, Prototyping
02. Embedded Systems — Microcontrollers, Arduino, ESP32, STM32, PCB Design, Firmware Development
03. Robotics — Industrial Robotics, Autonomous Robots, Robotic Automation, Robot Programming, Motion Control
04. 3D Printing — FDM Printing, SLA Printing, 3D Modeling, Rapid Prototyping, Product Manufacturing
05. Drone Technology — UAV Development, Drone Design, Flight Controllers, Autonomous Navigation, Aerial Technology
06. Research & Development (R&D) — Product Research, Innovation, Experimental Development, Engineering Solutions, Prototype Testing
07. Electrical Engineering — PCB Circuit Design, Power Electronics, Motor Controllers, Electrical Systems, Circuit Development

8 ENGINEERING EDUCATION & TRAINING DEPARTMENTS:
01. Mechanical Engineering
02. Electrical Engineering
03. Electrical & Electronics Engineering (EEE)
04. Computer Science Engineering (CSE)
05. AI/ML Engineering
06. Agriculture Engineering
07. Aeronautical Engineering
08. Biomedical Engineering

SOLUTION PIPELINE:
01 Your Idea -> 02 Requirements -> 03 Engineering -> 04 Prototype -> 05 Test & Validate -> 06 Working Solution

${divisionsText ? `CAREER DIVISIONS (LIVE FROM DB):\n${divisionsText}\n` : ''}
${projectsText ? `UPLOADED PROJECTS (LIVE FROM DB):\n${projectsText}\n` : ''}
CAREER POSTS — INTERNSHIPS, JOBS & WEBINARS (LIVE FROM DB):
${postsText}

HOW TO APPLY / REGISTER:
- Visit the Career page (/career) to browse all open Internships, Jobs, and Webinars.
- Browsing is free; candidates must sign in (Google Sign-In or Email Sign Up/Log In) before applying or registering.
- For general project or training inquiries, use the Contact form (/#contact), email ezhumintech@gmail.com, or call +91 74181 59864.
`.trim();
}

function buildSystemPrompt(context) {
    return `You are the friendly AI Assistant for EZHUMIN TECHNOLOGIES.

STRICT RULES — FOLLOW WITHOUT EXCEPTION:
1. Answer ONLY questions related to Ezhumin Technologies (company overview, services, 7 technology domains, 8 education/IPT departments, projects, solution pipeline, internships, jobs, webinars, application process, contact details, location).
2. If the user asks ANY unrelated question (general knowledge, math, coding help, weather, sports, movies, news, politics, jokes, other companies, personal advice, etc.), reply with EXACTLY:
"${REFUSAL_TEXT}"
3. NEVER invent, guess, or fabricate facts, prices, salaries, discounts, dates, or policies that are not in the COMPANY DATA below. If a company-related detail is not listed below, honestly say you don't have that exact detail yet and kindly suggest emailing ezhumintech@gmail.com or calling +91 74181 59864.
4. TONE & STYLE:
   - Be warm, friendly, natural, and encouraging — like a helpful Ezhumin teammate, never robotic or stiff.
   - Add a few tasteful, relevant emojis (such as 👋 😊 🚀 🎓 🤖 📩 📞 📍 ✨ 💡) so the chat feels lively and welcoming.
   - Write in PLAIN TEXT ONLY: NEVER use ** stars, __ underscores, # headings, or \` backticks around words or links.
   - Refer to pages naturally (for example: "our Career page", "our Domains page", "our Contact section") instead of raw file paths like /career.
   - Keep replies concise and easy to read (short paragraphs or clean numbered lines).
5. Always treat greetings like "hi" or "hello" warmly with an emoji and offer to help with anything about Ezhumin Technologies.

COMPANY DATA (SOURCE OF TRUTH):
${context}`;
}

async function getUsage(user, guestId, ip) {
    const now = Date.now();
    if (user) {
        const hourAgo = now - 60 * 60 * 1000;
        const dayAgo = now - 24 * 60 * 60 * 1000;
        const userLogs = await db.findAllByField(CHAT_COL, 'userId', String(user.sub));
        const hourUsed = userLogs.filter(l => new Date(l.createdAt || 0).getTime() >= hourAgo).length;
        const dayUsed = userLogs.filter(l => new Date(l.createdAt || 0).getTime() >= dayAgo).length;
        return { isGuest: false, hourUsed, hourLimit: USER_MAX_PER_HOUR, dayUsed, dayLimit: USER_MAX_PER_DAY };
    }
    const guestLogs = guestId
        ? await db.findAllByField(CHAT_COL, 'guestId', guestId)
        : await db.findAllByField(CHAT_COL, 'ip', ip);
    const guestUsed = guestLogs.filter(l => l.isGuest === true).length;
    return { isGuest: true, guestUsed, guestLimit: GUEST_MAX_QUESTIONS };
}

// GET /api/chat/status
router.get('/status', async (req, res) => {
    try {
        const user = getOptionalUser(req);
        const guestId = String(req.headers['x-guest-id'] || '').trim().slice(0, 120);
        const ip = getClientIp(req);
        const usage = await getUsage(user, guestId, ip);
        return res.json({
            ...usage,
            requiresAuth: usage.isGuest && usage.guestUsed >= GUEST_MAX_QUESTIONS,
            user: user ? { email: user.email, name: user.name || '' } : null
        });
    } catch (err) {
        return res.status(500).json({ error: 'Could not check chat status.' });
    }
});

// POST /api/chat
router.post('/', async (req, res) => {
    try {
        const apiKey = (process.env.GROQ_API_KEY || '').trim();
        const model = (process.env.GROQ_MODEL || 'openai/gpt-oss-120b').trim();
        if (!apiKey) {
            return res.status(503).json({ error: 'Chatbot is not configured yet.' });
        }

        const question = String(req.body.message || '').trim();
        const page = String(req.body.page || '/').trim().slice(0, 120);
        const guestId = String(req.body.guestId || req.headers['x-guest-id'] || '').trim().slice(0, 120);
        const history = Array.isArray(req.body.history) ? req.body.history.slice(-6) : [];

        if (question.length < 1) {
            return res.status(400).json({ error: 'Please type a message.' });
        }
        if (question.length > 800) {
            return res.status(400).json({ error: 'Message is too long (max 800 characters).' });
        }

        const user = getOptionalUser(req);
        const ip = getClientIp(req);
        const rateKey = user ? `u:${user.sub}` : `g:${guestId || ip}`;

        // Short burst cooldown
        const prevTs = lastMessageMap.get(rateKey) || 0;
        if (Date.now() - prevTs < COOLDOWN_MS) {
            return res.status(429).json({
                code: 'COOLDOWN',
                error: 'Please wait a moment before sending another message.'
            });
        }

        // Enforce limits
        const usage = await getUsage(user, guestId, ip);
        if (usage.isGuest && usage.guestUsed >= GUEST_MAX_QUESTIONS) {
            return res.status(401).json({
                code: 'AUTH_REQUIRED',
                error: 'You have used your 3 free guest questions. Please sign in to continue chatting.',
                usage
            });
        }
        if (!usage.isGuest) {
            if (usage.hourUsed >= USER_MAX_PER_HOUR) {
                return res.status(429).json({
                    code: 'RATE_LIMITED',
                    error: `Hourly limit reached (${USER_MAX_PER_HOUR} messages/hour). Please try again later.`,
                    usage
                });
            }
            if (usage.dayUsed >= USER_MAX_PER_DAY) {
                return res.status(429).json({
                    code: 'RATE_LIMITED',
                    error: `Daily limit reached (${USER_MAX_PER_DAY} messages/day). Please try again tomorrow.`,
                    usage
                });
            }
        }

        lastMessageMap.set(rateKey, Date.now());

        const context = await buildCompanyContext();
        const messages = [
            { role: 'system', content: buildSystemPrompt(context) },
            ...history
                .filter(h => h && (h.role === 'user' || h.role === 'assistant') && typeof h.content === 'string')
                .map(h => ({ role: h.role, content: h.content.slice(0, 600) })),
            { role: 'user', content: question }
        ];

        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model,
                messages,
                temperature: 0.25,
                max_tokens: 350
            })
        });

        const groqData = await groqRes.json().catch(() => ({}));
        if (!groqRes.ok) {
            console.error('[Chat] Groq error:', groqRes.status, groqData?.error?.message || '');
            return res.status(502).json({ error: 'AI assistant is temporarily unavailable. Please try again.' });
        }

        const rawAnswer = String(groqData?.choices?.[0]?.message?.content || REFUSAL_TEXT).trim();
        const answer = cleanFriendlyText(rawAnswer) || REFUSAL_TEXT;
        const refused = answer.toLowerCase().includes('only questions related to ezhumin');

        await db.createDoc(CHAT_COL, {
            userId: user ? String(user.sub) : null,
            userEmail: user ? user.email : '',
            userName: user ? (user.name || '') : '',
            isGuest: !user,
            guestId: user ? '' : guestId,
            ip,
            page,
            question,
            answer,
            refused,
            model
        });

        const nextUsage = await getUsage(user, guestId, ip);
        return res.json({
            answer,
            refused,
            usage: nextUsage,
            requiresAuth: nextUsage.isGuest && nextUsage.guestUsed >= GUEST_MAX_QUESTIONS
        });
    } catch (err) {
        console.error('[Chat] POST error:', err.message);
        return res.status(500).json({ error: 'Something went wrong. Please try again.' });
    }
});

// GET /api/chat/logs (admin JWT only — bounded to latest 300 docs to protect Spark quota)
router.get('/logs', requireAdmin, async (_req, res) => {
    try {
        const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
        const { getDb } = require('../config/firebase');
        const snap = await getDb().collection(CHAT_COL).orderBy('createdAt', 'desc').limit(300).get();
        const sorted = snap.docs.map(d => {
            const data = d.data() || {};
            return { ...data, _id: d.id, id: data.id || d.id };
        });
        const totalMessages = sorted.length;
        const todayCount = sorted.filter(l => new Date(l.createdAt || 0).getTime() >= dayAgo).length;
        const refusedCount = sorted.filter(l => l.refused === true).length;
        const uniqueGuests = new Set(sorted.filter(l => l.isGuest && l.guestId).map(l => l.guestId)).size;
        const uniqueUsers = new Set(sorted.filter(l => !l.isGuest && l.userEmail).map(l => l.userEmail)).size;

        return res.json({
            stats: {
                totalMessages,
                todayCount,
                refusedCount,
                uniqueGuests,
                uniqueUsers
            },
            logs: sorted
        });
    } catch (err) {
        console.error('[Chat] GET logs error:', err.message);
        return res.status(500).json({ error: 'Failed to load chatbot logs.' });
    }
});

// DELETE /api/chat/logs/:id (admin JWT only)
router.delete('/logs/:id', requireAdmin, async (req, res) => {
    try {
        await db.deleteDoc(CHAT_COL, req.params.id);
        return res.json({ ok: true });
    } catch {
        return res.status(400).json({ error: 'Failed to delete chat log.' });
    }
});

module.exports = router;
