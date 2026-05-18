const { getConnection, sql } = require('../config/database');
const auditLogger = require('../utils/auditLogger');

async function obtenerUsuarios(req, res) {
    try {
        const pool = await getConnection();
        const result = await pool.request().query('SELECT ClaveUsuario, NombreUsuario, Activo, Grupo, FechaAlta FROM Usuarios ORDER BY NombreUsuario');

        return res.json({ success: true, data: result.recordset });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'No se pudo obtener la lista de usuarios.', error: error.message });
    }
}

async function obtenerAuditoriaMesActual(req, res) {
    function parseDateOnly(value) {
        const text = String(value || '').trim();
        if (!text) return null;
        const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (!match) return null;
        const year = Number(match[1]);
        const month = Number(match[2]);
        const day = Number(match[3]);
        const date = new Date(year, month - 1, day);
        return Number.isNaN(date.getTime()) ? null : date;
    }

    try {
        const fechaInicio = String(req.query?.fechaInicio || '').trim();
        const fechaFin = String(req.query?.fechaFin || '').trim();
        const data = await auditLogger.readCurrentMonth();
        const fechaInicioDate = parseDateOnly(fechaInicio);
        const fechaFinDate = parseDateOnly(fechaFin);

        const dataFiltrada = data.filter((entry) => {
            const fechaDate = parseDateOnly(entry?.fecha);
            if (!fechaDate) return false;
            if (fechaInicioDate && fechaDate.getTime() < fechaInicioDate.getTime()) return false;
            if (fechaFinDate && fechaDate.getTime() > fechaFinDate.getTime()) return false;
            return true;
        });

        return res.json({ success: true, total: dataFiltrada.length, data: dataFiltrada });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'No se pudo leer la auditoría del mes actual.', error: error.message });
    }
}

module.exports = {
    obtenerUsuarios,
    obtenerAuditoriaMesActual,
};