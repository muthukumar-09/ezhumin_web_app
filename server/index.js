require('dotenv').config();
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');

const { initFirebase, FIRESTORE_DB_ID } = require('./config/firebase');
const db = require('./db/firestoreHelper');
const { createRateLimiter } = require('./middleware/rateLimit');
const authRoutes = require('./routes/auth');
const projectsRoutes = require('./routes/projects');
const careerRoutes = require('./routes/career');
const contactRoutes = require('./routes/contact');
const chatRoutes = require('./routes/chat');
const homeHeroRoutes = require('./routes/homeHero');
const mobileHeroRoutes = require('./routes/mobileHero');
const aboutHeroRoutes = require('./routes/aboutHero');
const ourProjectsRoutes = require('./routes/ourProjects');
const adminRoutes = require('./routes/admins');
const uploadRoutes = require('./routes/upload');

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Ensure JWT_SECRET exists in runtime (fail fast in production)
if (!process.env.JWT_SECRET) {
    if (IS_PROD) {
        console.error('[Server] FATAL: JWT_SECRET environment variable is required in production.');
        process.exit(1);
    }
    process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
    console.warn('[Server] JWT_SECRET not set in .env — using temporary random secret for local dev.');
}

// Restricted CORS (configure ALLOWED_ORIGINS as comma-separated URLs in production)
const defaultOrigins = [
    `http://localhost:${PORT}`,
    `http://127.0.0.1:${PORT}`,
    'https://ezhumintech.com',
    'https://www.ezhumintech.com',
    'https://ezhumin-tech-web.web.app',
    'https://ezhumin-tech-web.firebaseapp.com'
];
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
const originAllowlist = new Set(allowedOrigins.length > 0 ? allowedOrigins : defaultOrigins);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin) return callback(null, true); // same-origin / curl / server-to-server
        if (originAllowlist.has(origin)) return callback(null, true);
        if (!IS_PROD && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
            return callback(null, true);
        }
        return callback(null, false);
    },
    credentials: true
}));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

// API Rate Limiters (brute-force & spam protection)
const authLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 30, message: 'Too many authentication attempts. Please try again in 15 minutes.' });
const contactLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 15, message: 'Too many inquiries submitted. Please try again shortly.' });

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/forgot-password', authLimiter);
app.use('/api/contact', (req, res, next) => req.method === 'POST' ? contactLimiter(req, res, next) : next());

// API Routes
app.get('/api/health', (_req, res) => {
    res.json({
        ok: true,
        db: 'firestore',
        databaseId: FIRESTORE_DB_ID
    });
});
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectsRoutes);
app.use('/api/career', careerRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/home-hero', homeHeroRoutes);
app.use('/api/mobile-hero', mobileHeroRoutes);
app.use('/api/about-hero', aboutHeroRoutes);
app.use('/api/our-projects', ourProjectsRoutes);
app.use('/api/admins', adminRoutes);
app.use('/api/upload', uploadRoutes);

// Static files root
const rootDir = path.join(__dirname, '..');

// Strictly block direct /admin and /admin.html access (ONLY /ezhuminsuperadmin is allowed)
app.all(['/admin', '/admin/', '/admin.html'], (_req, res) => {
    res.status(404).type('text/plain').send('Not Found');
});

// Secret Super Admin route
app.get(['/ezhuminsuperadmin', '/ezhuminsuperadmin/'], (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.sendFile(path.join(rootDir, 'admin.html'));
});

// 301-redirect legacy public *.html URLs to clean extensionless URLs (preserving query strings)
const HTML_REDIRECTS = {
    '/index.html': '/',
    '/about.html': '/about',
    '/domains.html': '/domains',
    '/projects.html': '/projects',
    '/career.html': '/career'
};
app.use((req, res, next) => {
    if (req.method === 'GET' && HTML_REDIRECTS[req.path]) {
        const qsIndex = req.originalUrl.indexOf('?');
        const qs = qsIndex !== -1 ? req.originalUrl.slice(qsIndex) : '';
        return res.redirect(301, HTML_REDIRECTS[req.path] + qs);
    }
    return next();
});

// Clean extensionless page routes
app.get('/', (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(path.join(rootDir, 'index.html'));
});
app.get(['/about', '/about/'], (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(path.join(rootDir, 'about.html'));
});
app.get(['/domains', '/domains/'], (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(path.join(rootDir, 'domains.html'));
});
app.get(['/projects', '/projects/'], (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(path.join(rootDir, 'projects.html'));
});
app.get(['/career', '/career/'], (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(path.join(rootDir, 'career.html'));
});

// Static assets (CSS, JS, images, fonts, uploads) — extensions disabled so admin.html is never auto-served
app.use('/uploads', express.static(path.join(rootDir, 'uploads'), {
    maxAge: '7d'
}));
app.use(express.static(rootDir, {
    index: false,
    extensions: false,
    setHeaders: (res, filePath) => {
        if (/\.(?:css|js|png|jpg|jpeg|webp|svg|ico|woff2?|mp4|webm|webmanifest)$/i.test(filePath)) {
            res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
        } else {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        }
    }
}));

// Prevent leaking unknown /api routes as HTML
app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
});

async function seedAdminUser() {
    const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD || '';

    if (!email || !password) {
        console.warn('[Server] ADMIN_EMAIL or ADMIN_PASSWORD not set in .env — skipping admin seed.');
        return;
    }

    const existing = await db.findByField('users', 'email', email);
    const passwordHash = await bcrypt.hash(password, 10);

    if (!existing) {
        await db.createDoc('users', {
            email,
            name: 'Super Admin',
            passwordHash,
            role: 'admin',
            isActive: true,
            authProvider: 'local'
        });
        console.log(`[Server] Seeded Super Admin user in Firestore: ${email}`);
    } else {
        const same = existing.passwordHash
            ? await bcrypt.compare(password, existing.passwordHash)
            : false;
        if (!same || existing.role !== 'admin' || existing.isActive === false) {
            await db.updateDoc('users', existing._id, {
                passwordHash,
                role: 'admin',
                isActive: true
            });
            console.log(`[Server] Synced Super Admin account in Firestore: ${email}`);
        }
    }
}

async function start() {
    try {
        initFirebase();
        console.log(`[Firebase] Connected to Cloud Firestore database: "${FIRESTORE_DB_ID}"`);
        await seedAdminUser();
    } catch (err) {
        console.error('[Firebase] Initialization failed:', err.message);
        console.error('[Firebase] Check firebase-service-account.json and Firestore database ID.');
    }

    app.listen(PORT, () => {
        console.log(`[Server] Ezhumin Tech Web running at http://localhost:${PORT}`);
        console.log(`[Server] Career Page:  http://localhost:${PORT}/career`);
        console.log(`[Server] Super Admin:  http://localhost:${PORT}/ezhuminsuperadmin`);
    });
}

start();
