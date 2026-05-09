require('dotenv').config();
const express = require('express');
const sql = require('mssql');
const path = require('path');
const contribuyentesRoutes = require('./src/routes/contribuyentes.routes');
const dbRoutes = require('./src/routes/db.routes');
const healthRoutes = require('./src/routes/health.routes');
const auditRoutes = require('./src/routes/audit.routes');
const auditLogger = require('./src/utils/auditLogger');

const app = express();

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 8;
const loginAttempts = new Map();

function getClientIp(req) {
    const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    return forwarded || req.ip || req.socket?.remoteAddress || 'unknown';
}

function loginAttemptKey(req, user) {
    return `${getClientIp(req)}::${String(user || '').toUpperCase()}`;
}

function getLoginAttemptState(key) {
    const now = Date.now();
    const current = loginAttempts.get(key);
    if (!current) return { count: 0, firstAttemptAt: now };
    if (now - current.firstAttemptAt > LOGIN_WINDOW_MS) {
        return { count: 0, firstAttemptAt: now };
    }
    return current;
}

function registerFailedLogin(key) {
    const state = getLoginAttemptState(key);
    loginAttempts.set(key, { count: state.count + 1, firstAttemptAt: state.firstAttemptAt });
}

function clearLoginFailures(key) {
    loginAttempts.delete(key);
}

function getRetryAfterSeconds(key) {
    const state = getLoginAttemptState(key);
    if (state.count < LOGIN_MAX_ATTEMPTS) return 0;
    const elapsed = Date.now() - state.firstAttemptAt;
    return Math.max(1, Math.ceil((LOGIN_WINDOW_MS - elapsed) / 1000));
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

// --- CONFIGURACIÓN DE SQL SERVER ---
const dbConfig = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: process.env.DB_DATABASE,
    port: parseInt(process.env.DB_PORT) || 1433,
    options: {
        encrypt: String(process.env.DB_ENCRYPT || '').toLowerCase() === 'true',
        trustServerCertificate: String(process.env.DB_TRUST_SERVER_CERTIFICATE || 'true').toLowerCase() !== 'false'
    }
};

// --- ARCHIVOS ESTÁTICOS ---
app.use(express.static(path.join(__dirname, 'public')));

// --- RUTAS ---

// Ruta raíz que devuelve index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API del modulo de contribuyentes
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

// Ruta de login modificada (Lógica de cls_Contribuyentes)
app.post('/login', async (req, res) => {
    const user = String(req.body?.user || '').trim();
    const pass = String(req.body?.pass || '');
    const attemptKey = loginAttemptKey(req, user);

    if (!user || !pass || user.length > 100 || pass.length > 200) {
        return res.status(400).json({ success: false, message: 'Solicitud de autenticación inválida.' });
    }

    const retryAfterSeconds = getRetryAfterSeconds(attemptKey);
    if (retryAfterSeconds > 0) {
        res.setHeader('Retry-After', String(retryAfterSeconds));
        return res.status(429).json({ success: false, message: 'Demasiados intentos. Intenta de nuevo más tarde.' });
    }

    try {
        let pool = await sql.connect(dbConfig);
        
        const result = await pool.request()
            .input('u', sql.VarChar, user)
            .input('p', sql.VarChar, pass)
            .query('SELECT TOP 1 1 AS ok FROM Usuarios WHERE RTRIM(NombreUsuario) = @u AND RTRIM(Password) = @p');

        if (result.recordset.length > 0) {
            clearLoginFailures(attemptKey);
            try {
                await auditLogger.writeAudit({ movimiento: 'inicio_sesion', usuario: user });
            } catch (auditErr) {
                console.warn('No se pudo registrar auditoría de inicio de sesión:', auditErr.message);
            }
            res.json({ success: true });
        } else {
            registerFailedLogin(attemptKey);
            res.status(401).json({ success: false, message: 'Credenciales inválidas.' });
        }
    } catch (err) {
        console.error('Error de autenticación:', err.message);
        res.status(500).json({ success: false, message: 'No se pudo completar el inicio de sesión.' });
    }
});

// Ruta para el Dashboard (a donde redirige el app.js si el login es exitoso)
app.get('/dashboard', (req, res) => {
    // Asegúrate de tener un dashboard.html o cambia el nombre al que uses
    res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

// --- INICIO DEL SERVIDOR ---
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log('==============================================');
    console.log(`Servidor Tauro_Web activo en: http://localhost:${PORT}`);
    console.log(`Base de datos configurada: ${dbConfig.database}`);
    console.log('==============================================');
});