require('dotenv').config();
const express = require('express');
const path = require('path');
const jwt = require('jsonwebtoken');
const contribuyentesRoutes = require('./src/routes/contribuyentes.routes');
const dbRoutes = require('./src/routes/db.routes');
const healthRoutes = require('./src/routes/health.routes');
const auditRoutes = require('./src/routes/audit.routes');
const adminRoutes = require('./src/routes/admin.routes');
const { login, loginLimiter } = require('./src/controllers/auth.controller');
const verifyToken = require('./src/middleware/verifyToken');
const requireAdmin = require('./src/middleware/requireAdmin');
const auditLogger = require('./src/utils/auditLogger');
const JWT_SECRET = require('./src/config/jwtSecret');

const app = express();

function parseCookies(cookieHeader) {
    return String(cookieHeader || '')
        .split(';')
        .map((pair) => pair.trim())
        .filter(Boolean)
        .reduce((cookies, pair) => {
            const separatorIndex = pair.indexOf('=');
            if (separatorIndex < 0) return cookies;
            const key = pair.slice(0, separatorIndex).trim();
            const value = pair.slice(separatorIndex + 1).trim();
            cookies[key] = decodeURIComponent(value);
            return cookies;
        }, {});
}

function verifyDashboardAccess(req, res, next) {
    if (!['/dashboard', '/dashboard.html'].includes(req.path)) {
        return next();
    }

    const cookies = parseCookies(req.headers.cookie);
    const token = cookies.tauro_admin_token;

    if (!token) {
        return res.redirect(302, '/');
    }

    try {
        require('jsonwebtoken').verify(token, JWT_SECRET);
        return next();
    } catch (error) {
        return res.redirect(302, '/');
    }
}

function verifyAdminAccess(req, res, next) {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies.tauro_admin_token;

    if (!token) {
        return res.redirect(302, '/');
    }

    try {
        const payload = jwt.verify(token, JWT_SECRET);
        if (payload && payload.isAdmin === true) {
            req.user = payload;
            return next();
        }
        return res.redirect(302, '/dashboard');
    } catch (error) {
        return res.redirect(302, '/');
    }
}

// Middleware para procesar JSON y formularios
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (req.secure) {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
});
app.use((req, res, next) => {
    const enforceHttps = String(process.env.ENFORCE_HTTPS || '').toLowerCase() === 'true';
    if (enforceHttps && !req.secure) {
        return res.status(426).json({ success: false, message: 'HTTPS requerido.' });
    }
    next();
});

// --- ARCHIVOS ESTÁTICOS ---
app.use(verifyDashboardAccess);
app.use(express.static(path.join(__dirname, 'public')));

// --- RUTAS ---

// Ruta raíz que devuelve index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API del modulo de contribuyentes
app.post('/login', loginLimiter, login);

app.post('/logout', (req, res) => {
    res.setHeader('Set-Cookie', 'tauro_admin_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
    return res.json({ success: true });
});

app.get('/admin', verifyAdminAccess, (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.use('/api/admin', verifyToken, requireAdmin, adminRoutes);
app.use('/api', verifyToken);
app.use('/api/contribuyentes', contribuyentesRoutes);
app.use('/api/db', dbRoutes);
app.use('/api/auditoria', auditRoutes);
app.use('/api', healthRoutes);

auditLogger.init().catch((err) => {
    console.warn('No se pudo inicializar el logger de auditoría:', err.message);
});

// Respuesta JSON para rutas API inexistentes (evita errores de parseo en frontend)
app.use('/api', (req, res) => {
    res.status(404).json({
        success: false,
        message: 'Ruta API no encontrada. Verifica URL y metodo HTTP.'
    });
});

// Ruta para el Dashboard (a donde redirige el app.js si el login es exitoso)
app.get('/dashboard', (req, res) => {
    // Asegúrate de tener un dashboard.html o cambia el nombre al que uses
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

// --- INICIO DEL SERVIDOR ---
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log('==============================================');
    console.log(`Servidor Tauro_Web activo en: http://localhost:${PORT}`);
    console.log(`Base de datos configurada: ${process.env.DB_DATABASE || 'no definida'}`);
    console.log('==============================================');
});