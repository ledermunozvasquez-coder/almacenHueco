/**
 * Validadores de productos e inventario — Spec 005.
 */

const { body, param, query } = require('express-validator');

const validarCrearProducto = [
  body('codigo').trim().notEmpty().isLength({ max: 20 }).withMessage('Código obligatorio (máximo 20 caracteres)'),
  body('nombre').trim().isLength({ min: 3, max: 100 }).withMessage('Nombre obligatorio (3-100)'),
  body('descripcion').optional().trim().isLength({ max: 300 }).withMessage('Descripción máxima 300'),
  body('id_categoria').isInt({ min: 1 }).withMessage('Categoría requerida'),
  body('referencia').optional().trim().isLength({ max: 40 }),
  body('talla').optional().trim().isLength({ max: 10 }),
  body('color').optional().trim().isLength({ max: 30 }),
  body('costo').isNumeric().custom((v) => Number(v) >= 0).withMessage('Costo debe ser ≥ 0'),
  body('existencia_inicial').optional().isInt({ min: 0 }).withMessage('Existencia inicial entero ≥ 0'),
  body('stock_minimo').optional().isInt({ min: 0 }).withMessage('Stock mínimo entero ≥ 0'),
  body('estado').optional().isIn(['activo', 'inactivo', '1', '0', 1, 0]),
  body('impuesto_id').optional().isInt({ min: 1 }),
];

const validarListarProductos = [
  query('page').optional().isInt({ min: 1 }).withMessage('Página inválida'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Límite inválido'),
  query('categoria').optional().isInt({ min: 1 }).withMessage('Categoría inválida'),
  query('estado').optional().isIn(['0', '1', 0, 1]).withMessage('Estado inválido'),
  query('q').optional().isString(),
  query('costo').optional().isIn(['true', 'false', '1', '0']),
];

const validarBuscarProductos = [
  query('q').optional().isString(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('categoria').optional().isInt({ min: 1 }),
  query('estado').optional().isIn(['0', '1', 0, 1]),
  query('costo').optional().isIn(['true', 'false', '1', '0']),
];

const validarObtenerProducto = [
  param('id').isInt({ min: 1 }).withMessage('ID de producto inválido'),
  query('costo').optional().isIn(['true', 'false', '1', '0']),
];

const validarEditarProducto = [
  param('id').isInt({ min: 1 }).withMessage('ID de producto inválido'),
  body('nombre').optional().trim().isLength({ min: 3, max: 100 }),
  body('descripcion').optional().trim().isLength({ max: 300 }),
  body('costo').optional().isNumeric().custom((v) => Number(v) >= 0),
  body('precio_venta').optional().isNumeric().custom((v) => Number(v) >= 0),
  body('id_categoria').optional().isInt({ min: 1 }),
  body('impuesto_id').optional().isInt({ min: 1 }),
  body('existencia').optional().notEmpty().withMessage('La existencia no se edita; use ajustes'),
];

const validarCambiarEstadoProducto = [
  param('id').isInt({ min: 1 }).withMessage('ID de producto inválido'),
  body('estado').isIn(['activo', 'inactivo', '1', '0', 1, 0]).withMessage('Estado inválido'),
  body('motivo').trim().notEmpty().isLength({ max: 150 }).withMessage('Motivo obligatorio (máximo 150 caracteres)'),
];

const validarEliminarProducto = [
  param('id').isInt({ min: 1 }).withMessage('ID de producto inválido'),
];

const validarProductosSinVentas = [
  query('meses').optional().isInt({ min: 1, max: 60 }).withMessage('Meses inválido'),
];

const validarExistenciasBajas = [];

const validarAjusteExistencia = [
  param('id').isInt({ min: 1 }).withMessage('ID de producto inválido'),
  body('cantidad').isInt({ min: 0 }).withMessage('Cantidad entero ≥ 0'),
  body('motivo').trim().notEmpty().withMessage('Motivo obligatorio'),
];

const validarMovimientosProducto = [
  param('id').isInt({ min: 1 }).withMessage('ID de producto inválido'),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

const validarComportamientoProducto = [
  param('id').isInt({ min: 1 }).withMessage('ID de producto inválido'),
  query('desde').optional().isISO8601().withMessage('Fecha desde inválida'),
  query('hasta').optional().isISO8601().withMessage('Fecha hasta inválida'),
];

const validarCatalogo = [
  query('categoria').optional().isInt({ min: 1 }),
  query('talla').optional().isString(),
  query('color').optional().isString(),
  query('q').optional().isString(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

module.exports = {
  validarCrearProducto,
  validarListarProductos,
  validarBuscarProductos,
  validarObtenerProducto,
  validarEditarProducto,
  validarCambiarEstadoProducto,
  validarEliminarProducto,
  validarProductosSinVentas,
  validarExistenciasBajas,
  validarAjusteExistencia,
  validarMovimientosProducto,
  validarComportamientoProducto,
  validarCatalogo,
};
