const jwt = require('jsonwebtoken');
const JWT_SECRET = require('../config/jwtSecret');

function verifyToken(req, res, next) {
    const authHeader = String(req.headers.authorization || '');
    const match = authHeader.match(/^Bearer\s+(.+)$/i);

    if (!match) {
        return res.status(401).json({ success: false, message: 'Token no proporcionado.' });
    }

    try {
        req.auth = jwt.verify(match[1], JWT_SECRET);
        req.user = req.auth;
        return next();
    } catch (error) {
        const message = error.name === 'TokenExpiredError' ? 'Token expirado.' : 'Token inválido.';
        return res.status(401).json({ success: false, message });
    }
}

module.exports = verifyToken;