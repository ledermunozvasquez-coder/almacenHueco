/**
 * Rutas de Compras — Spec 007 (Compras)
 * Endpoints: HU-52 a HU-59
 */

const express = require('express');
const router = express.Router();

const {
  crearCompraController,
  listarComprasController,
  obtenerCompraController,
  anularCompraController,
  obtenerPdfCompraController,
  reporteComprasController,
} = require('./compras.controller');

const {
  validarCrearCompra,
  validarListarCompras,
  validarObtenerCompra,
  validarAnularCompra,
  validarReporteCompras,
} = require('./compras.validator');

const { validarCampos } = require('../../middlewares/validacion');
const { authenticateToken } = require('../../middlewares/auth');
const { requirePermission } = require('../../middlewares/permisos');

// --- HU-52: Crear una compra ---
router.post(
  '/compras',
  authenticateToken,
  requirePermission('compras_crear'),
  validarCrearCompra,
  validarCampos,
  crearCompraController
);

// --- HU-54: Listar compras ---
router.get(
  '/compras',
  authenticateToken,
  requirePermission('compras_listar'),
  validarListarCompras,
  validarCampos,
  listarComprasController
);

// --- HU-55: Buscar compras ---
router.get(
  '/compras/buscar',
  authenticateToken,
  requirePermission('compras_listar'),
  validarListarCompras,
  validarCampos,
  listarComprasController
);

// --- HU-56: Detalle de una compra ---
router.get(
  '/compras/:id',
  authenticateToken,
  requirePermission('compras_listar'),
  validarObtenerCompra,
  validarCampos,
  obtenerCompraController
);

// --- HU-57: Anular una compra ---
router.patch(
  '/compras/:id/anulacion',
  authenticateToken,
  requirePermission('compras_anular'),
  validarAnularCompra,
  validarCampos,
  anularCompraController
);

// --- HU-58: PDF de una compra (pendiente) ---
router.get(
  '/compras/:id/pdf',
  authenticateToken,
  requirePermission('compras_crear'),
  validarObtenerCompra,
  validarCampos,
  obtenerPdfCompraController
);

// --- HU-59: Reporte de compras de un mes (pendiente) ---
router.get(
  '/reportes/compras',
  authenticateToken,
  requirePermission('compras_listar'),
  validarReporteCompras,
  validarCampos,
  reporteComprasController
);

module.exports = router;
