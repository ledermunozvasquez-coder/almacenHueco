/**
 * Rutas de Usuarios — Spec 002 (Gestión de usuarios)
 * Endpoints: HU-12 a HU-21
 */

const express = require('express');
const router = express.Router();

const {
  crearUsuarioController,
  listarUsuariosController,
  obtenerUsuarioController,
  editarUsuarioController,
  cambiarEstadoUsuarioController,
  eliminarUsuarioController,
  obtenerMiPerfilController,
  editarMiPerfilController,
  reporteUsuariosController,
} = require('./usuarios.controller');

const {
  validarCrearUsuario,
  validarListarUsuarios,
  validarObtenerUsuario,
  validarEditarUsuario,
  validarCambiarEstadoUsuario,
  validarEliminarUsuario,
  validarEditarMiPerfil,
  validarReporteUsuarios,
} = require('./usuarios.validator');

const { validarCampos } = require('../../middlewares/validacion');
const { authenticateToken } = require('../../middlewares/auth');
const { requirePermission } = require('../../middlewares/permisos');

// --- HU-12: Crear usuarios ---
router.post(
  '/usuarios',
  authenticateToken,
  requirePermission('usuarios_crear'),
  validarCrearUsuario,
  validarCampos,
  crearUsuarioController
);

// --- HU-13: Listar usuarios ---
router.get(
  '/usuarios',
  authenticateToken,
  requirePermission('usuarios_listar'),
  validarListarUsuarios,
  validarCampos,
  listarUsuariosController
);

// --- HU-14: Buscar usuarios ---
router.get(
  '/usuarios/buscar',
  authenticateToken,
  requirePermission('usuarios_listar'),
  validarListarUsuarios,
  validarCampos,
  listarUsuariosController
);

// Estas rutas deben preceder a /:id para que "me" no se interprete como un ID.
router.get(
  '/usuarios/me',
  authenticateToken,
  obtenerMiPerfilController
);

router.put(
  '/usuarios/me',
  authenticateToken,
  validarEditarMiPerfil,
  validarCampos,
  editarMiPerfilController
);

// --- HU-15: Detalle de un usuario ---
router.get(
  '/usuarios/:id',
  authenticateToken,
  requirePermission('usuarios_ver'),
  validarObtenerUsuario,
  validarCampos,
  obtenerUsuarioController
);

// --- HU-16: Editar un usuario ---
router.put(
  '/usuarios/:id',
  authenticateToken,
  requirePermission('usuarios_editar'),
  validarEditarUsuario,
  validarCampos,
  editarUsuarioController
);

// --- HU-17: Cambiar el estado de un usuario ---
router.patch(
  '/usuarios/:id/estado',
  authenticateToken,
  requirePermission('usuarios_estado'),
  validarCambiarEstadoUsuario,
  validarCampos,
  cambiarEstadoUsuarioController
);

// --- HU-18: Eliminar un usuario ---
router.delete(
  '/usuarios/:id',
  authenticateToken,
  requirePermission('usuarios_eliminar'),
  validarEliminarUsuario,
  validarCampos,
  eliminarUsuarioController
);

// --- HU-21: Reporte de usuarios (PDF/Excel pendiente) ---
router.get(
  '/reportes/usuarios',
  authenticateToken,
  requirePermission('usuarios_crear'),
  validarReporteUsuarios,
  validarCampos,
  reporteUsuariosController
);

module.exports = router;
