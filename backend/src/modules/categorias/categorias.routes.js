/**
 * Rutas de Categorías — Spec 004 (Categorías de productos)
 * Endpoints: HU-27 a HU-33
 */

const express = require('express');
const router = express.Router();

const {
  crearCategoriaController,
  listarCategoriasController,
  obtenerCategoriaController,
  editarCategoriaController,
  cambiarEstadoCategoriaController,
  eliminarCategoriaController,
  listarHistorialController,
  restaurarHistorialController,
} = require('./categorias.controller');

const {
  validarCrearCategoria,
  validarListarCategorias,
  validarObtenerCategoria,
  validarEditarCategoria,
  validarCambiarEstadoCategoria,
  validarEliminarCategoria,
  validarHistorialCategoria,
  validarRestaurarHistorial,
} = require('./categorias.validator');

const { validarCampos } = require('../../middlewares/validacion');
const { authenticateToken } = require('../../middlewares/auth');
const { requirePermission } = require('../../middlewares/permisos');

// --- HU-27: Agregar una categoría ---
router.post(
  '/categorias',
  authenticateToken,
  requirePermission('categorias_crear'),
  validarCrearCategoria,
  validarCampos,
  crearCategoriaController
);

// --- HU-28: Listar categorías ---
router.get(
  '/categorias',
  authenticateToken,
  requirePermission('categorias_listar'),
  validarListarCategorias,
  validarCampos,
  listarCategoriasController
);

// --- HU-29: Buscar categorías ---
router.get(
  '/categorias/buscar',
  authenticateToken,
  requirePermission('categorias_listar'),
  validarListarCategorias,
  validarCampos,
  listarCategoriasController
);

// --- HU-30: Detalle de una categoría ---
router.get(
  '/categorias/:id',
  authenticateToken,
  requirePermission('categorias_ver'),
  validarObtenerCategoria,
  validarCampos,
  obtenerCategoriaController
);

// --- HU-31: Editar categoría / historial / restauración ---
router.put(
  '/categorias/:id',
  authenticateToken,
  requirePermission('categorias_editar'),
  validarEditarCategoria,
  validarCampos,
  editarCategoriaController
);

router.patch(
  '/categorias/:id',
  authenticateToken,
  requirePermission('categorias_editar'),
  validarEditarCategoria,
  validarCampos,
  editarCategoriaController
);

router.get(
  '/categorias/:id/historial',
  authenticateToken,
  requirePermission('categorias_editar'),
  validarHistorialCategoria,
  validarCampos,
  listarHistorialController
);

router.post(
  '/categorias/:id/historial/:idHistorial/restauracion',
  authenticateToken,
  requirePermission('categorias_editar'),
  validarRestaurarHistorial,
  validarCampos,
  restaurarHistorialController
);

// --- HU-32: Eliminar una categoría ---
router.delete(
  '/categorias/:id',
  authenticateToken,
  requirePermission('categorias_eliminar'),
  validarEliminarCategoria,
  validarCampos,
  eliminarCategoriaController
);

// --- HU-33: Cambiar el estado de una categoría ---
router.patch(
  '/categorias/:id/estado',
  authenticateToken,
  requirePermission('categorias_estado'),
  validarCambiarEstadoCategoria,
  validarCampos,
  cambiarEstadoCategoriaController
);

module.exports = router;
