/**
 * Validadores para roles — Spec 001.
 * Reglas de validación por endpoint usando express-validator.
 */

const { body, param, query } = require('express-validator');

const validarCrearRol = [
  body('nombre_rol')
    .trim()
    .notEmpty()
    .withMessage('El nombre del rol es obligatorio')
    .isLength({ min: 3, max: 40 })
    .withMessage('El nombre debe tener entre 3 y 40 caracteres'),
  body('descripcion')
    .trim()
    .notEmpty()
    .withMessage('La descripción es obligatoria')
    .isLength({ min: 5, max: 150 })
    .withMessage('La descripción debe tener entre 5 y 150 caracteres'),
  body('permisos')
    .isArray({ min: 1 })
    .withMessage('Debe asociar al menos un permiso'),
  body('permisos.*')
    .isInt({ min: 1 })
    .withMessage('Cada permiso debe ser un ID válido'),
];

const validarEditarRol = [
  param('id').isInt({ min: 1 }).withMessage('ID de rol inválido'),
  body('nombre_rol')
    .optional()
    .trim()
    .isLength({ min: 3, max: 40 })
    .withMessage('El nombre debe tener entre 3 y 40 caracteres'),
  body('descripcion')
    .optional()
    .trim()
    .isLength({ min: 5, max: 150 })
    .withMessage('La descripción debe tener entre 5 y 150 caracteres'),
];

const validarObtenerRol = [
  param('id').isInt({ min: 1 }).withMessage('ID de rol inválido'),
];

const validarCambiarEstadoRol = [
  param('id').isInt({ min: 1 }).withMessage('ID de rol inválido'),
  body('estado').isIn(['activo', 'inactivo']).withMessage('Estado inválido: activo o inactivo'),
];

const validarEliminarRol = [
  param('id').isInt({ min: 1 }).withMessage('ID de rol inválido'),
];

const validarListarRoles = [
  query('page').optional().isInt({ min: 1 }).withMessage('Página inválida'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Límite inválido'),
  query('q').optional().isString(),
];

const validarAsignarPermisos = [
  param('id').isInt({ min: 1 }).withMessage('ID de rol inválido'),
  body('permisos')
    .isArray({ min: 1 })
    .withMessage('Debe enviar al menos un permiso'),
  body('permisos.*').isInt({ min: 1 }).withMessage('Cada permiso debe ser un ID válido'),
];

const validarListarPermisosRol = [
  param('id').isInt({ min: 1 }).withMessage('ID de rol inválido'),
  query('page').optional().isInt({ min: 1 }).withMessage('Página inválida'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Límite inválido'),
  query('q').optional().isString(),
];

const validarRetirarPermiso = [
  param('id').isInt({ min: 1 }).withMessage('ID de rol inválido'),
  param('idPermiso').isInt({ min: 1 }).withMessage('ID de permiso inválido'),
];

module.exports = {
  validarCrearRol,
  validarEditarRol,
  validarObtenerRol,
  validarCambiarEstadoRol,
  validarEliminarRol,
  validarListarRoles,
  validarAsignarPermisos,
  validarListarPermisosRol,
  validarRetirarPermiso,
};
