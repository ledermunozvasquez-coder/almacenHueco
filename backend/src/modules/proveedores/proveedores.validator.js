/**
 * Validadores de proveedores — Spec 006.
 */

const { body, param, query } = require('express-validator');

const validarCrearProveedor = [
  body('nit').trim().isLength({ min: 3, max: 15 }).withMessage('NIT obligatorio (3-15)'),
  body('razon_social').trim().isLength({ min: 2, max: 100 }).withMessage('Razón social obligatoria'),
  body('nombre_contacto').trim().isLength({ min: 2, max: 50 }).withMessage('Nombre de contacto obligatorio'),
  body('apellido_contacto').optional().trim().isLength({ max: 50 }),
  body('tipo_documento').optional().isIn(['CC', 'CE', 'NIT']),
  body('documento').optional().trim().isLength({ min: 5, max: 15 }),
  body('correo').optional().isEmail().withMessage('Correo inválido'),
  body('telefono').trim().isLength({ min: 5, max: 45 }).withMessage('Teléfono obligatorio'),
  body('direccion').optional().trim().isLength({ max: 120 }),
  body('ciudad').optional().trim().isLength({ max: 60 }),
  body('regimen').optional().isIn(['responsable_iva', 'no_responsable_iva']),
];

const validarListarProveedores = [
  query('page').optional().isInt({ min: 1 }).withMessage('Página inválida'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Límite inválido'),
  query('estado').optional().isIn(['0', '1', 0, 1]).withMessage('Estado inválido'),
  query('q').optional().isString(),
];

const validarObtenerProveedor = [
  param('id').isInt({ min: 1 }).withMessage('ID de proveedor inválido'),
];

const validarEditarProveedor = [
  param('id').isInt({ min: 1 }).withMessage('ID de proveedor inválido'),
  body('razon_social').optional().trim().isLength({ min: 2, max: 100 }),
  body('nit').optional().trim().isLength({ min: 3, max: 15 }),
  body('nombre_contacto').optional().trim().isLength({ min: 2, max: 50 }),
  body('apellido_contacto').optional().trim().isLength({ max: 50 }),
  body('telefono').optional().trim().isLength({ min: 5, max: 45 }),
  body('correo').optional().isEmail(),
  body('direccion').optional().trim().isLength({ max: 120 }),
  body('ciudad').optional().trim().isLength({ max: 60 }),
];

const validarCambiarEstadoProveedor = [
  param('id').isInt({ min: 1 }).withMessage('ID de proveedor inválido'),
  body('estado').isIn(['activo', 'inactivo', '1', '0', 1, 0]).withMessage('Estado inválido'),
];

const validarEliminarProveedor = [
  param('id').isInt({ min: 1 }).withMessage('ID de proveedor inválido'),
];

module.exports = {
  validarCrearProveedor,
  validarListarProveedores,
  validarObtenerProveedor,
  validarEditarProveedor,
  validarCambiarEstadoProveedor,
  validarEliminarProveedor,
};
