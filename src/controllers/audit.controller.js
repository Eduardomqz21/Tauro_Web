const { writeAudit, readCurrentMonth } = require('../utils/auditLogger');

function getAuditUser(req) {
  return String(req.body?.usuario || req.query?.usuario || req.headers['x-admin-usuario'] || req.headers['x-audit-usuario'] || '').trim();
}

async function registrarAuditoria(req, res) {
  const usuario = getAuditUser(req);
  const movimiento = String(req.body?.movimiento || req.query?.movimiento || '').trim();

  if (!movimiento) {
    return res.status(400).json({ success: false, message: 'Movimiento es requerido.' });
  }
  if (!usuario) {
    return res.status(400).json({ success: false, message: 'Usuario es requerido para auditoría.' });
  }

  try {
    const audit = await writeAudit({ movimiento, usuario });
    return res.json({ success: true, data: audit });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function obtenerAuditoriaMesActual(req, res) {
  try {
    const data = await readCurrentMonth();
    return res.json({ success: true, total: data.length, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = {
  registrarAuditoria,
  obtenerAuditoriaMesActual,
};
