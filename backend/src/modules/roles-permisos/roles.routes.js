/**
 * Rutas de Roles — Spec 001 (Roles y permisos)
 * Endpoints: HU-01 a HU-07 (roles)
 */

const express = require('express');
const router = express.Router();

const {
  crearRolController,
  editarRolController,
  listarRolesController,
  obtenerRolController,
  cambiarEstadoRolController,
  eliminarRolController,
  asignarPermisosController,
  listarPermisosDeRolController,
  retirarPermisoController,
} = require('./roles.controller');

const {
  validarCrearRol,
  validarEditarRol,
  validarObtenerRol,
  validarCambiarEstadoRol,
  validarEliminarRol,
  validarListarRoles,
  validarAsignarPermisos,
  validarListarPermisosRol,
  validarRetirarPermiso,
} = require('./roles.validator');

const { validarCampos } = require('../../middlewares/validacion');
const { authenticateToken } = require('../../middlewares/auth');
const { requirePermission } = require('../../middlewares/permisos');

// --- HU-01: Crear un rol ---
router.post(
  '/roles',
  authenticateToken,
  requirePermission('roles_crear'),
  validarCrearRol,
  validarCampos,
  crearRolController
);

// --- HU-02: Editar un rol ---
router.put(
  '/roles/:id',
  authenticateToken,
  requirePermission('roles_editar'),
  validarEditarRol,
  validarCampos,
  editarRolController
);

// --- HU-03: Listar roles ---
router.get(
  '/roles',
  authenticateToken,
  requirePermission('roles_listar'),
  validarListarRoles,
  validarCampos,
  listarRolesController
);

// --- HU-04: Buscar un rol ---
router.get(
  '/roles/buscar',
  authenticateToken,
  requirePermission('roles_listar'),
  validarListarRoles,
  validarCampos,
  listarRolesController
);

// --- HU-05: Detalle de un rol ---
router.get(
  '/roles/:id',
  authenticateToken,
  requirePermission('roles_ver'),
  validarObtenerRol,
  validarCampos,
  obtenerRolController
);

// --- HU-06: Cambiar el estado de un rol ---
router.patch(
  '/roles/:id/estado',
  authenticateToken,
  requirePermission('roles_estado'),
  validarCambiarEstadoRol,
  validarCampos,
  cambiarEstadoRolController
);

// --- HU-07: Eliminar un rol ---
router.delete(
  '/roles/:id',
  authenticateToken,
  requirePermission('roles_eliminar'),
  validarEliminarRol,
  validarCampos,
  eliminarRolController
);

// --- HU-08: Asociar permisos a un rol ---
router.post(
  '/roles/:id/permisos',
  authenticateToken,
  requirePermission('permisos_asignar'),
  validarAsignarPermisos,
  validarCampos,
  asignarPermisosController
);

// --- HU-09: Listar los permisos de un rol ---
router.get(
  '/roles/:id/permisos',
  authenticateToken,
  requirePermission('permisos_listar'),
  validarListarPermisosRol,
  validarCampos,
  listarPermisosDeRolController
);

// --- HU-10: Buscar los permisos de un rol ---
router.get(
  '/roles/:id/permisos/buscar',
  authenticateToken,
  requirePermission('permisos_listar'),
  validarListarPermisosRol,
  validarCampos,
  listarPermisosDeRolController
);

// --- HU-11: Remover un permiso de un rol ---
router.delete(
  '/roles/:id/permisos/:idPermiso',
  authenticateToken,
  requirePermission('permisos_retirar'),
  validarRetirarPermiso,
  validarCampos,
  retirarPermisoController
);

module.exports = router;
