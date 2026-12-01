/**
 * Validadores de clientes — Spec 008.
 */

const { body, param, query } = require('express-validator');

const validarCrearCliente = [
  body('tipo_cliente').optional().isIn(['mayorista', 'detal']).withMessage('Tipo de cliente inválido'),
  body('tipo_documento').isIn(['CC', 'CE', 'NIT', 'PAS']).withMessage('Tipo de documento inválido'),
  body('numero_documento').trim().isLength({ min: 5, max: 15 }).withMessage('Documento obligatorio (5-15)'),
  body('nombre_contacto').trim().isLength({ min: 2, max: 50 }).withMessage('Nombre de contacto obligatorio'),
  body('apellido').trim().isLength({ min: 2, max: 50 }).withMessage('Apellido obligatorio'),
  body('correo').isEmail().withMessage('Correo inválido'),
  body('telefono').trim().isLength({ min: 5, max: 45 }).withMessage('Teléfono obligatorio'),
  body('direccion').optional().trim().isLength({ max: 120 }),
  body('ciudad').optional().trim().isLength({ max: 60 }),
  body('nit').optional().trim().isLength({ max: 15 }),
  body('razon_social').optional().trim().isLength({ max: 100 }),
  body('acepta_tratamiento_datos').optional().isBoolean(),
];

const validarListarClientes = [
  query('page').optional().isInt({ min: 1 }).withMessage('Página inválida'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Límite inválido'),
  query('tipo').optional().isIn(['mayorista', 'detal']).withMessage('Tipo inválido'),
  query('estado').optional().isIn(['0', '1', 0, 1]).withMessage('Estado inválido'),
  query('q').optional().isString(),
];

const validarObtenerCliente = [
  param('id').isInt({ min: 1 }).withMessage('ID de cliente inválido'),
];

const validarEditarCliente = [
  param('id').isInt({ min: 1 }).withMessage('ID de cliente inválido'),
  body('nombre_contacto').optional().trim().isLength({ min: 2, max: 50 }),
  body('apellido').optional().trim().isLength({ min: 2, max: 50 }),
  body('correo').optional().isEmail(),
  body('telefono').optional().trim().isLength({ min: 5, max: 45 }),
  body('direccion').optional().trim().isLength({ max: 120 }),
  body('ciudad').optional().trim().isLength({ max: 60 }),
  body('numero_documento').optional().trim().isLength({ min: 5, max: 15 }),
];

const validarCambiarEstadoCliente = [
  param('id').isInt({ min: 1 }).withMessage('ID de cliente inválido'),
  body('estado').isIn(['activo', 'inactivo', '1', '0', 1, 0]).withMessage('Estado inválido'),
];

const validarEliminarCliente = [
  param('id').isInt({ min: 1 }).withMessage('ID de cliente inválido'),
];

module.exports = {
  validarCrearCliente,
  validarListarClientes,
  validarObtenerCliente,
  validarEditarCliente,
  validarCambiarEstadoCliente,
  validarEliminarCliente,
};
