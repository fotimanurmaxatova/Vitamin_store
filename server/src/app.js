const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const cardRoutes = require('./routes/cardRoutes');
const wishlistRoutes = require('./routes/wishlistRoutes');
const settingsController = require('./controllers/settingsController');
const contactController = require('./controllers/contactController');
const { contactRules } = require('./middleware/validators');
const { checkValidation } = require('./middleware/validate');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Render (and most PaaS) put a reverse proxy in front of the app.
// Trust one proxy hop so req.ip and rate limiting use the real client IP.
app.set('trust proxy', 1);
app.disable('x-powered-by');

// --- Security headers (helmet) ---
// Bootstrap is served from /vendor, so everything can stay on 'self'.
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'"],
            imgSrc: ["'self'", 'data:', 'https:'],
            fontSrc: ["'self'"],
            connectSrc: ["'self'"],
            objectSrc: ["'none'"],
            frameAncestors: ["'none'"],
            baseUri: ["'self'"],
            formAction: ["'self'"],
            // Only force HTTPS in production (plain http://localhost would break otherwise).
            upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null
        }
    }
}));

// --- CORS ---
// The frontend is served by this same server (same origin), so CORS is only
// needed if a frontend is hosted elsewhere. Allowed origins come from the
// CORS_ORIGINS env variable (comma separated). Default: none (same-origin only).
const allowedOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        // Same-origin requests and tools like curl/Postman send no Origin header.
        if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
        return callback(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600
}));

// --- Body parsing with a size limit ---
app.use(express.json({ limit: '10kb' }));

// --- Rate limiting ---
const isTest = process.env.NODE_ENV === 'test';
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => isTest,
    message: { status: 'error', message: 'Too many requests, please try again later' }
});
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => isTest,
    message: { status: 'error', message: 'Too many login attempts, please try again in 15 minutes' }
});

// The public contact form is limited separately to stop spam.
const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => isTest,
    message: { status: 'error', message: 'Too many messages, please try again in 15 minutes' }
});

app.use('/api', apiLimiter);

// --- API routes ---
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
});

app.get('/api/db-health', async (req, res, next) => {
    try {
        const pool = require('./config/db');
        const result = await pool.query('SELECT NOW() AS server_time');
        res.json({ status: 'connected', serverTime: result.rows[0].server_time });
    } catch (error) {
        next(error);
    }
});

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/cards', cardRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.get('/api/settings', settingsController.get);
app.post('/api/contact', contactLimiter, contactRules, checkValidation, contactController.create);

// Unknown /api routes return JSON 404 (not the HTML front page).
app.use('/api', notFound);

// --- Static frontend ---
// Bootstrap is served from node_modules, so no CDN is needed (CSP stays 'self').
app.use('/vendor/bootstrap', express.static(
    path.join(path.dirname(require.resolve('bootstrap/package.json')), 'dist'),
    { maxAge: process.env.NODE_ENV === 'production' ? '7d' : 0 }
));
// HTML, JS and CSS are revalidated on every load (ETag, a quick 304 when nothing changed),
// so a new deploy reaches visitors at once and old and new JS modules are never mixed.
// Images and fonts rarely change and are cached for a day.
const isProd = process.env.NODE_ENV === 'production';
app.use(express.static(path.join(__dirname, '..', '..', 'client'), {
    extensions: ['html'],
    setHeaders: (res, filePath) => {
        res.setHeader('Cache-Control', /\.(html|js|css)$/.test(filePath) || !isProd
            ? 'no-cache'
            : 'public, max-age=86400');
    }
}));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
