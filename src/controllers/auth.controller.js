const jwt = require('jsonwebtoken');
const { getConnection, sql } = require('../config/database');
const auditLogger = require('../utils/auditLogger');

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 8;
const JWT_SECRET = process.env.JWT_SECRET || 'tauro-web-dev-secret';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '8h';
const loginAttempts = new Map();

function parseJwtExpiresInToSeconds(expiresIn) {
    if (typeof expiresIn === 'number' && Number.isFinite(expiresIn)) {
        return expiresIn;
    }

    const match = String(expiresIn || '').trim().match(/^(\d+)([smhd])$/i);
    if (!match) return 8 * 60 * 60;

    const amount = Number(match[1]);
    const unit = match[2].toLowerCase();
    const multipliers = { s: 1, m: 60, h: 3600, d: 86400 };
    return amount * (multipliers[unit] || 3600);
}

function serializeAuthCookie(token, req) {
    const parts = [
        `tauro_admin_token=${encodeURIComponent(token)}`,
        'Path=/',
        'HttpOnly',
        'SameSite=Lax',
        `Max-Age=${parseJwtExpiresInToSeconds(JWT_EXPIRES_IN)}`
    ];

    if (req.secure) {
        parts.push('Secure');
    }

    return parts.join('; ');
}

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

async function login(req, res) {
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
        const pool = await getConnection();
        const result = await pool.request()
            .input('u', sql.VarChar(100), user)
            .input('p', sql.VarChar(200), pass)
            .query('SELECT TOP 1 1 AS ok FROM Usuarios WHERE RTRIM(NombreUsuario) = @u AND RTRIM(Password) = @p');

        if (result.recordset.length > 0) {
            clearLoginFailures(attemptKey);
            const token = jwt.sign({ user }, JWT_SECRET, {
                subject: user,
                expiresIn: JWT_EXPIRES_IN,
            });

            try {
                await auditLogger.writeAudit({ movimiento: 'inicio_sesion', usuario: user });
            } catch (auditErr) {
                console.warn('No se pudo registrar auditoría de inicio de sesión:', auditErr.message);
            }

            res.setHeader('Set-Cookie', serializeAuthCookie(token, req));

            return res.json({ success: true, token, user });
        }

        registerFailedLogin(attemptKey);
        return res.status(401).json({ success: false, message: 'Credenciales inválidas.' });
    } catch (error) {
        console.error('Error de autenticación:', error.message);
        return res.status(500).json({ success: false, message: 'No se pudo completar el inicio de sesión.' });
    }
}

module.exports = {
    login,
};