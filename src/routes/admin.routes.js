const express = require('express');
const router = express.Router();
const { obtenerUsuarios, obtenerAuditoriaMesActual } = require('../controllers/admin.controller');

router.get('/', obtenerUsuarios);
router.get('/auditoria', obtenerAuditoriaMesActual);

module.exports = router;