/**
 * Rutas de Clientes — Spec 008 (Clientes)
 * Endpoints: HU-60 a HU-66
 */

const express = require('express');
const router = express.Router();

const {
  crearClienteController,
  listarClientesController,
  buscarClientesController,
  obtenerClienteController,
  editarClienteController,
  eliminarClienteController,
  cambiarEstadoClienteController,
} = require('./clientes.controller');

const {
  validarCrearCliente,
  validarListarClientes,
  validarObtenerCliente,
  validarEditarCliente,
  validarCambiarEstadoCliente,
  validarEliminarCliente,
} = require('./clientes.validator');

const { validarCampos } = require('../../middlewares/validacion');
const { authenticateToken } = require('../../middlewares/auth');
const { requirePermission } = require('../../middlewares/permisos');

// --- HU-60: Agregar un cliente ---
router.post(
  '/clientes',
  authenticateToken,
  requirePermission('clientes_crear'),
  validarCrearCliente,
  validarCampos,
  crearClienteController
);

// --- HU-61: Listar clientes ---
router.get(
  '/clientes',
  authenticateToken,
  requirePermission('clientes_listar'),
  validarListarClientes,
  validarCampos,
  listarClientesController
);

// --- HU-62: Buscar clientes ---
router.get(
  '/clientes/buscar',
  authenticateToken,
  requirePermission('clientes_listar'),
  validarListarClientes,
  validarCampos,
  buscarClientesController
);

// --- HU-63: Detalle de un cliente ---
router.get(
  '/clientes/:id',
  authenticateToken,
  requirePermission('clientes_ver'),
  validarObtenerCliente,
  validarCampos,
  obtenerClienteController
);

// --- HU-64: Editar un cliente ---
router.put(
  '/clientes/:id',
  authenticateToken,
  requirePermission('clientes_editar'),
  validarEditarCliente,
  validarCampos,
  editarClienteController
);

// --- HU-65: Eliminar un cliente ---
router.delete(
  '/clientes/:id',
  authenticateToken,
  requirePermission('clientes_eliminar'),
  validarEliminarCliente,
  validarCampos,
  eliminarClienteController
);

// --- HU-66: Cambiar el estado de un cliente ---
router.patch(
  '/clientes/:id/estado',
  authenticateToken,
  requirePermission('clientes_estado'),
  validarCambiarEstadoCliente,
  validarCampos,
  cambiarEstadoClienteController
);

module.exports = router;
