const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const { getConnection, sql } = require('../config/database');
const auditLogger = require('../utils/auditLogger');
const JWT_SECRET = require('../config/jwtSecret');

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 8;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '8h';

function serializeAuthCookie(token, req) {
    const parts = [
        `tauro_admin_token=${encodeURIComponent(token)}`,
        'Path=/',
        'HttpOnly',
        'SameSite=Lax'
    ];

    if (req.secure) {
        parts.push('Secure');
    }

    return parts.join('; ');
}

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 8,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({
        success: false,
        message: 'Demasiados intentos. Intenta de nuevo más tarde.'
    })
});

async function login(req, res) {
    const user = String(req.body?.user || '').trim();
    const pass = String(req.body?.pass || '');

    if (!user || !pass || user.length > 100 || pass.length > 200) {
        return res.status(400).json({ success: false, message: 'Solicitud de autenticación inválida.' });
    }

    try {
        const pool = await getConnection();
        const result = await pool.request()
            .input('u', sql.VarChar(100), user)
            .input('p', sql.VarChar(200), pass)
            .query("SELECT TOP 1 ClaveUsuario, Niveles, Grupo FROM Usuarios WHERE RTRIM(NombreUsuario) = @u AND RTRIM(Password) = @p");

        if (result.recordset.length > 0) {
            const usuarioDb = result.recordset[0];
            const claveUsuario = String(usuarioDb.ClaveUsuario || '').trim();
            const isAdmin = usuarioDb.Niveles?.startsWith('11111') || usuarioDb.Grupo === 'ADMIN';

            const token = jwt.sign({ user, claveUsuario, isAdmin }, JWT_SECRET, {
                subject: user,
                expiresIn: JWT_EXPIRES_IN,
            });

            try {
                await auditLogger.writeAudit({ movimiento: 'inicio_sesion', usuario: user });
            } catch (auditErr) {
                console.warn('No se pudo registrar auditoría de inicio de sesión:', auditErr.message);
            }

            res.setHeader('Set-Cookie', serializeAuthCookie(token, req));

            return res.json({ success: true, token, user, claveUsuario, isAdmin });
        }
        return res.status(401).json({ success: false, message: 'Credenciales inválidas.' });
    } catch (error) {
        console.error('Error de autenticación:', error.message);
        return res.status(500).json({ success: false, message: 'No se pudo completar el inicio de sesión.' });
    }
}

module.exports = {
    login,
    loginLimiter,
};