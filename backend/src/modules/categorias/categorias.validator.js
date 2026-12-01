/**
 * Validadores de categorías — Spec 004.
 */

const { body, param, query } = require('express-validator');

const validarCrearCategoria = [
  body('nombre').trim().isLength({ min: 2, max: 60 }).withMessage('Nombre obligatorio (2-60)'),
  body('descripcion').optional().trim().isLength({ max: 200 }).withMessage('Descripción máxima 200'),
  body('id_categoria_padre').optional().isInt({ min: 1 }).withMessage('Categoría padre inválida'),
];

const validarListarCategorias = [
  query('page').optional().isInt({ min: 1 }).withMessage('Página inválida'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Límite inválido'),
  query('estado').optional().isIn(['0', '1', 0, 1]).withMessage('Estado inválido'),
  query('q').optional().isString(),
];

const validarObtenerCategoria = [
  param('id').isInt({ min: 1 }).withMessage('ID de categoría inválido'),
];

const validarEditarCategoria = [
  param('id').isInt({ min: 1 }).withMessage('ID de categoría inválido'),
  body('nombre').optional().trim().isLength({ min: 2, max: 60 }),
  body('descripcion').optional().trim().isLength({ max: 200 }),
];

const validarCambiarEstadoCategoria = [
  param('id').isInt({ min: 1 }).withMessage('ID de categoría inválido'),
  body('estado').isIn(['activa', 'inactiva', '0', '1', 0, 1]).withMessage('Estado inválido'),
];

const validarEliminarCategoria = [
  param('id').isInt({ min: 1 }).withMessage('ID de categoría inválido'),
];

const validarHistorialCategoria = [
  param('id').isInt({ min: 1 }).withMessage('ID de categoría inválido'),
];

const validarRestaurarHistorial = [
  param('id').isInt({ min: 1 }).withMessage('ID de categoría inválido'),
  param('idHistorial').isInt({ min: 1 }).withMessage('ID de historial inválido'),
];

module.exports = {
  validarCrearCategoria,
  validarListarCategorias,
  validarObtenerCategoria,
  validarEditarCategoria,
  validarCambiarEstadoCategoria,
  validarEliminarCategoria,
  validarHistorialCategoria,
  validarRestaurarHistorial,
};
