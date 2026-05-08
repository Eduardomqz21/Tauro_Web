const express = require('express');
const router = express.Router();
const { registrarAuditoria, obtenerAuditoriaMesActual } = require('../controllers/audit.controller');

router.get('/', obtenerAuditoriaMesActual);
router.post('/', registrarAuditoria);

module.exports = router;
