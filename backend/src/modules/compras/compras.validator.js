/**
 * Validadores de compras — Spec 007.
 */

const { body, param, query } = require('express-validator');

const validarCrearCompra = [
  body('id_proveedor').isInt({ min: 1 }).withMessage('Proveedor requerido'),
  body('metodo_pago').optional().isIn(['efectivo', 'transferencia', 'credito_proveedor']).withMessage('Método de pago inválido'),
  body('fecha_compra').optional().isISO8601().withMessage('Fecha de compra inválida'),
  body('observaciones').optional().trim().isLength({ max: 200 }),
  body('productos').isArray({ min: 1 }).withMessage('Al menos un producto requerido'),
  body('productos.*.Producto_id').isInt({ min: 1 }).withMessage('Producto requerido'),
  body('productos.*.cantidad').isInt({ min: 1 }).withMessage('Cantidad debe ser mayor a 0'),
  body('productos.*.costo_unitario').isNumeric().custom((v) => Number(v) > 0).withMessage('Costo unitario debe ser mayor a 0'),
];

const validarListarCompras = [
  query('page').optional().isInt({ min: 1 }).withMessage('Página inválida'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Límite inválido'),
  query('estado').optional().isIn(['registrada', 'anulada', '0', '1']).withMessage('Estado inválido'),
  query('proveedor').optional().isInt({ min: 1 }).withMessage('ID de proveedor inválido'),
  query('q').optional().isString(),
  query('desde').optional().isISO8601().withMessage('Fecha desde inválida'),
  query('hasta').optional().isISO8601().withMessage('Fecha hasta inválida'),
];

const validarObtenerCompra = [
  param('id').isInt({ min: 1 }).withMessage('ID de compra inválido'),
];

const validarAnularCompra = [
  param('id').isInt({ min: 1 }).withMessage('ID de compra inválido'),
  body('motivo_anulacion').trim().notEmpty().withMessage('Motivo de anulación requerido'),
];

const validarReporteCompras = [
  query('mes').matches(/^\d{4}-(0[1-9]|1[0-2])$/).withMessage('Mes inválido; use YYYY-MM'),
  query('formato').isIn(['pdf']).withMessage('El formato debe ser pdf'),
];

module.exports = {
  validarCrearCompra,
  validarListarCompras,
  validarObtenerCompra,
  validarAnularCompra,
  validarReporteCompras,
};
