/**
 * Rutas de Ventas — Spec 011
 */

const express = require('express');
const router = express.Router();

const {
  crearVentaController,
  confirmarVentaController,
  obtenerComprobanteController,
  agregarProductosController,
  quitarProductoController,
  listarVentasController,
  anularVentaController,
  obtenerVentaController,
  reporteVentasController,
  facturarPedidoController
} = require('./ventas.controller');

const {
  validarCrearVenta,
  validarConfirmarVenta,
  validarAgregarProductoVenta,
  validarQuitarProductoVenta,
  validarListarVentas,
  validarAnularVenta,
  validarFacturarPedido
} = require('./ventas.validator');

const { validarCampos } = require('../../middlewares/validacion');
const { authenticateToken } = require('../../middlewares/auth');
const { requirePermission } = require('../../middlewares/permisos');

// POST /api/v1/ventas — Crear una venta (HU-95)
router.post(
  '/ventas',
  authenticateToken,
  requirePermission('ventas_crear'),
  validarCrearVenta,
  validarCampos,
  crearVentaController
);

// PATCH /api/v1/ventas/:id/confirmacion — Confirmar venta (HU-95)
router.patch(
  '/ventas/:id/confirmacion',
  authenticateToken,
  requirePermission('ventas_crear'),
  validarConfirmarVenta,
  validarCampos,
  confirmarVentaController
);

// GET /api/v1/ventas/:id/comprobante.pdf — Comprobante PDF (HU-95)
router.get(
  '/ventas/:id/comprobante.pdf',
  authenticateToken,
  validarConfirmarVenta,
  validarCampos,
  obtenerComprobanteController
);

// POST /api/v1/ventas/:id/productos — Agregar productos (HU-96)
router.post(
  '/ventas/:id/productos',
  authenticateToken,
  requirePermission('ventas_crear'),
  validarAgregarProductoVenta,
  validarCampos,
  agregarProductosController
);

// DELETE /api/v1/ventas/:id/productos/:idProducto — Quitar producto (HU-97)
router.delete(
  '/ventas/:id/productos/:idProducto',
  authenticateToken,
  requirePermission('ventas_crear'),
  validarQuitarProductoVenta,
  validarCampos,
  quitarProductoController
);

// GET /api/v1/ventas — Listar y buscar ventas (HU-98, HU-99)
router.get(
  '/ventas',
  authenticateToken,
  validarListarVentas,
  validarCampos,
  listarVentasController
);

// PATCH /api/v1/ventas/:id/anulacion — Anular venta (HU-101)
router.patch(
  '/ventas/:id/anulacion',
  authenticateToken,
  requirePermission('ventas_anular'),
  validarAnularVenta,
  validarCampos,
  anularVentaController
);

// GET /api/v1/ventas/:id — Detalle de venta (HU-102)
router.get(
  '/ventas/:id',
  authenticateToken,
  validarConfirmarVenta,
  validarCampos,
  obtenerVentaController
);

// GET /api/v1/reportes/ventas — Reporte de ventas (HU-100, HU-102)
router.get(
  '/reportes/ventas',
  authenticateToken,
  requirePermission('ventas_crear'),
  reporteVentasController
);

// POST /api/v1/pedidos/:id/venta — Facturar un pedido (HU-103)
router.post(
  '/pedidos/:id/venta',
  authenticateToken,
  requirePermission('ventas_crear'),
  validarFacturarPedido,
  validarCampos,
  facturarPedidoController
);

module.exports = router;
