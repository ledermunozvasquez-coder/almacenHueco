/**
 * Rutas de Proveedores — Spec 006 (Proveedores)
 * Endpoints: HU-45 a HU-51
 */

const express = require('express');
const router = express.Router();

const {
  crearProveedorController,
  listarProveedoresController,
  buscarProveedoresController,
  obtenerProveedorController,
  editarProveedorController,
  cambiarEstadoProveedorController,
  eliminarProveedorController,
} = require('./proveedores.controller');

const {
  validarCrearProveedor,
  validarListarProveedores,
  validarObtenerProveedor,
  validarEditarProveedor,
  validarCambiarEstadoProveedor,
  validarEliminarProveedor,
} = require('./proveedores.validator');

const { validarCampos } = require('../../middlewares/validacion');
const { authenticateToken } = require('../../middlewares/auth');
const { requirePermission } = require('../../middlewares/permisos');

// --- HU-45: Crear un proveedor ---
router.post(
  '/proveedores',
  authenticateToken,
  requirePermission('proveedores_crear'),
  validarCrearProveedor,
  validarCampos,
  crearProveedorController
);

// --- HU-46: Listar proveedores ---
router.get(
  '/proveedores',
  authenticateToken,
  requirePermission('proveedores_listar'),
  validarListarProveedores,
  validarCampos,
  listarProveedoresController
);

// --- HU-47: Buscar proveedores ---
router.get(
  '/proveedores/buscar',
  authenticateToken,
  requirePermission('proveedores_listar'),
  validarListarProveedores,
  validarCampos,
  buscarProveedoresController
);

// --- HU-48: Detalle de un proveedor ---
router.get(
  '/proveedores/:id',
  authenticateToken,
  requirePermission('proveedores_ver'),
  validarObtenerProveedor,
  validarCampos,
  obtenerProveedorController
);

// --- HU-49: Modificar un proveedor ---
router.put(
  '/proveedores/:id',
  authenticateToken,
  requirePermission('proveedores_editar'),
  validarEditarProveedor,
  validarCampos,
  editarProveedorController
);

// --- HU-50: Cambiar el estado de un proveedor ---
router.patch(
  '/proveedores/:id/estado',
  authenticateToken,
  requirePermission('proveedores_estado'),
  validarCambiarEstadoProveedor,
  validarCampos,
  cambiarEstadoProveedorController
);

// --- HU-51: Eliminar un proveedor ---
router.delete(
  '/proveedores/:id',
  authenticateToken,
  requirePermission('proveedores_eliminar'),
  validarEliminarProveedor,
  validarCampos,
  eliminarProveedorController
);

module.exports = router;
