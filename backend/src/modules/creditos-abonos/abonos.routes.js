/**
 * Rutas de Abonos — Spec 010
 */

const express = require('express');
const router = express.Router();

const {
  registrarAbonoBodegaController,
  registrarAbonoClienteController,
  verificarAbonoController,
  listarAbonosController,
  obtenerMisAbonosController,
  obtenerAbonoController,
  anularAbonoController,
  obtenerPdfAbonoController
} = require('./abonos.controller');

const {
  validarCrearAbono,
  validarVerificarAbono,
  validarAnularAbono,
  validarListarAbonos
} = require('./abonos.validator');

const { validarCampos } = require('../../middlewares/validacion');
const { authenticateToken } = require('../../middlewares/auth');
const { requirePermission } = require('../../middlewares/permisos');

// POST /api/v1/pedidos/:id/abonos — Registrar abono por bodega (HU-87)
router.post(
  '/pedidos/:id/abonos',
  authenticateToken,
  requirePermission('abonos_registrar'),
  validarCrearAbono,
  validarCampos,
  registrarAbonoBodegaController
);

// POST /api/v1/clientes/me/pedidos/:id/abonos — Registrar abono como cliente (HU-88)
router.post(
  '/clientes/me/pedidos/:id/abonos',
  authenticateToken,
  validarCrearAbono,
  validarCampos,
  registrarAbonoClienteController
);

// PATCH /api/v1/abonos/:id/verificacion — Verificar/rechazar abono (HU-88)
router.patch(
  '/abonos/:id/verificacion',
  authenticateToken,
  requirePermission('abonos_registrar'),
  validarVerificarAbono,
  validarCampos,
  verificarAbonoController
);

// GET /api/v1/abonos — Listar abonos (HU-89, HU-90)
router.get(
  '/abonos',
  authenticateToken,
  validarListarAbonos,
  validarCampos,
  listarAbonosController
);

// GET /api/v1/clientes/me/abonos — Mis abonos (HU-89)
router.get(
  '/clientes/me/abonos',
  authenticateToken,
  validarListarAbonos,
  validarCampos,
  obtenerMisAbonosController
);

// GET /api/v1/abonos/:id — Detalle de abono (HU-91)
router.get(
  '/abonos/:id',
  authenticateToken,
  obtenerAbonoController
);

// PATCH /api/v1/abonos/:id/anulacion — Anular abono (HU-92)
router.patch(
  '/abonos/:id/anulacion',
  authenticateToken,
  requirePermission('creditos_crear'),
  validarAnularAbono,
  validarCampos,
  anularAbonoController
);

// GET /api/v1/abonos/:id/pdf — PDF de abono (HU-93)
router.get(
  '/abonos/:id/pdf',
  authenticateToken,
  obtenerPdfAbonoController
);

module.exports = router;
