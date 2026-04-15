const express = require('express');
const {
  buscarContribuyentes,
  altaContribuyente,
  buscarAdeudosContribuyente,
  consultarAdeudos,
  pagarAdeudos,
  consultarHistorialPagos,
} = require('../controllers/contribuyentes.controller');

const router = express.Router();

router.get('/', buscarContribuyentes);
router.post('/', altaContribuyente);
router.get('/historial-pagos', consultarHistorialPagos);
router.get('/adeudos/buscar', buscarAdeudosContribuyente);
router.get('/:id/adeudos', consultarAdeudos);
router.post('/:id/pagos', pagarAdeudos);

module.exports = router;