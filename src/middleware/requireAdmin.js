function requireAdmin(req, res, next) {
    if (req.user?.isAdmin === true) {
        return next();
    }

    return res.status(403).json({ success: false, message: 'Acceso denegado. Se requieren privilegios de administrador.' });
}

module.exports = requireAdmin;