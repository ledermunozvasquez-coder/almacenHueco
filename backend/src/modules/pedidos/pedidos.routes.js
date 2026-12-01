/**
 * Rutas de Pedidos — Spec 009
 * 13 endpoints + 1 tarea programada (HU-77)
 */

const express = require('express');
const router = express.Router();

const {
  crearPedidoController,
  hacerPedidoClienteController,
  agregarProductosController,
  quitarProductoController,
  cambiarEstadoController,
  listarPedidosController,
  obtenerMisPedidosController,
  obtenerPedidoController,
  anularPedidoController,
  obtenerPdfPedidoController,
  obtenerPedidosPorVencerController,
  registrarEnvioController,
  informePedidosController,
  ejecutarAnulacionAutomaticaController
} = require('./pedidos.controller');

const {
  validarCrearPedido,
  validarCrearPedidoCliente,
  validarAgregarProducto,
  validarQuitarProducto,
  validarCambiarEstado,
  validarAnularPedido,
  validarRegistrarEnvio,
  validarListarPedidos,
  validarObtenerPedidosVencidos
} = require('./pedidos.validator');

const { validarCampos } = require('../../middlewares/validacion');
const { authenticateToken } = require('../../middlewares/auth');
const { requirePermission } = require('../../middlewares/permisos');

// --- HU-67: Crear un pedido (bodega) ---
router.post(
  '/pedidos',
  authenticateToken,
  requirePermission('pedidos_crear'),
  validarCrearPedido,
  validarCampos,
  crearPedidoController
);

// --- HU-68: Hacer un pedido como cliente ---
router.post(
  '/clientes/me/pedidos',
  authenticateToken,
  validarCrearPedidoCliente,
  validarCampos,
  hacerPedidoClienteController
);

// --- HU-69: Agregar productos al pedido ---
router.post(
  '/pedidos/:id/productos',
  authenticateToken,
  requirePermission('pedidos_crear'),
  validarAgregarProducto,
  validarCampos,
  agregarProductosController
);

// --- HU-70: Quitar un producto del pedido ---
router.delete(
  '/pedidos/:id/productos/:idProducto',
  authenticateToken,
  requirePermission('pedidos_crear'),
  validarQuitarProducto,
  validarCampos,
  quitarProductoController
);

// --- HU-71: Cambiar el estado del pedido ---
router.patch(
  '/pedidos/:id/estado',
  authenticateToken,
  requirePermission('pedidos_editar_estado'),
  validarCambiarEstado,
  validarCampos,
  cambiarEstadoController
);

// --- HU-72: Listar pedidos (unificado con búsqueda HU-73) ---
router.get(
  '/pedidos',
  authenticateToken,
  validarListarPedidos,
  validarCampos,
  listarPedidosController
);

// --- HU-72: Pedidos del cliente autenticado ---
router.get(
  '/clientes/me/pedidos',
  authenticateToken,
  validarListarPedidos,
  validarCampos,
  obtenerMisPedidosController
);

// --- HU-77: Pedidos por vencer (alerta) ---
router.get(
  '/pedidos/por-vencer',
  authenticateToken,
  validarObtenerPedidosVencidos,
  validarCampos,
  obtenerPedidosPorVencerController
);

// --- HU-74: Detalle de un pedido ---
router.get(
  '/pedidos/:id',
  authenticateToken,
  obtenerPedidoController
);

// --- HU-75: Anular un pedido ---
router.patch(
  '/pedidos/:id/anulacion',
  authenticateToken,
  requirePermission('pedidos_anular'),
  validarAnularPedido,
  validarCampos,
  anularPedidoController
);

// --- HU-76: PDF de un pedido ---
router.get(
  '/pedidos/:id/pdf',
  authenticateToken,
  obtenerPdfPedidoController
);

// --- HU-78: Registrar envío ---
router.patch(
  '/pedidos/:id/envio',
  authenticateToken,
  requirePermission('pedidos_crear'),
  validarRegistrarEnvio,
  validarCampos,
  registrarEnvioController
);

// --- HU-79: Informe de pedidos ---
router.get(
  '/reportes/pedidos',
  authenticateToken,
  requirePermission('pedidos_crear'),
  informePedidosController
);

// --- HU-77: Ejecutar anulación automática (tarea programada) ---
router.post(
  '/pedidos/vencidos/ejecutar-anulacion',
  authenticateToken,
  requirePermission('pedidos_anular'),
  ejecutarAnulacionAutomaticaController
);

module.exports = router;
