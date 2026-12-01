/**
 * Validadores para ventas usando express-validator.
 */

const { body, param, query } = require('express-validator');

const validarCrearVenta = [
  body('Clientes_id').isInt({ min: 1 }).withMessage('Cliente requerido'),
  body('metodo_pago').isIn(['efectivo', 'transferencia', 'credito']).withMessage('Método de pago inválido'),
  body('subtotal').isDecimal().custom(value => Number(value) > 0).withMessage('Subtotal debe ser mayor a 0'),
  body('iva').isDecimal().custom(value => Number(value) >= 0).withMessage('IVA no puede ser negativo'),
  body('total').isDecimal().custom(value => Number(value) > 0).withMessage('Total debe ser mayor a 0'),
  body('productos').isArray({ min: 1 }).withMessage('Al menos un producto requerido'),
  body('productos.*.Producto_id').isInt({ min: 1 }).withMessage('Producto requerido'),
  body('productos.*.cantidad').isInt({ min: 1 }).withMessage('Cantidad debe ser mayor a 0'),
  body('productos.*.precio_unitario').isDecimal()
    .custom(value => Number(value) > 0).withMessage('Precio unitario debe ser mayor a 0')
];

const validarConfirmarVenta = [
  param('id').isInt({ min: 1 }).withMessage('ID de venta inválido')
];

const validarAgregarProductoVenta = [
  param('id').isInt({ min: 1 }).withMessage('ID de venta inválido'),
  body('productos').isArray({ min: 1 }).withMessage('Productos requeridos'),
  body('productos.*.Producto_id').isInt({ min: 1 }).withMessage('Producto requerido'),
  body('productos.*.cantidad').isInt({ min: 1 }).withMessage('Cantidad debe ser mayor a 0')
];

const validarQuitarProductoVenta = [
  param('id').isInt({ min: 1 }).withMessage('ID de venta inválido'),
  param('idProducto').isInt({ min: 1 }).withMessage('ID de producto inválido')
];

const validarListarVentas = [
  query('page').optional().isInt({ min: 1 }).withMessage('Página inválida'),
  query('limit').optional().isInt({ min: 1 }).withMessage('Límite inválido'),
  query('desde').optional().isISO8601().withMessage('Fecha desde inválida'),
  query('hasta').optional().isISO8601().withMessage('Fecha hasta inválida'),
  query('cliente').optional().isInt({ min: 1 }).withMessage('ID de cliente inválido'),
  query('estado').optional().isIn(['en_proceso', 'confirmada', 'anulada']),
  query('q').optional().isString(),
  query('hasta').custom((hasta, { req }) => {
    if (!hasta || !req.query.desde) return true;
    return new Date(hasta).getTime() >= new Date(req.query.desde).getTime();
  }).withMessage('La fecha hasta debe ser igual o posterior a desde')
];

const validarAnularVenta = [
  param('id').isInt({ min: 1 }).withMessage('ID de venta inválido'),
  body('motivo').notEmpty().withMessage('Motivo de anulación requerido')
];

const validarFacturarPedido = [
  param('id').isInt({ min: 1 }).withMessage('ID de pedido inválido')
];

module.exports = {
  validarCrearVenta,
  validarConfirmarVenta,
  validarAgregarProductoVenta,
  validarQuitarProductoVenta,
  validarListarVentas,
  validarAnularVenta,
  validarFacturarPedido
};
