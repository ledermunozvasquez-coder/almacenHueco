/**
 * Validadores para ventas usando express-validator.
 */

const { body, param, query } = require('express-validator');

const validarCrearVenta = [
  body('Clientes_id').isInt({ gt: 0 }).withMessage('Cliente requerido'),
  body('metodo_pago').isIn(['efectivo', 'transferencia', 'credito']).withMessage('Método de pago inválido'),
  body('subtotal').isDecimal().withMessage('Subtotal requerido'),
  body('iva').isDecimal().withMessage('IVA requerido'),
  body('total').isDecimal({ gt: 0 }).withMessage('Total debe ser mayor a 0'),
  body('productos').isArray({ min: 1 }).withMessage('Al menos un producto requerido'),
  body('productos.*.Producto_id').isInt({ gt: 0 }).withMessage('Producto requerido'),
  body('productos.*.cantidad').isInt({ gt: 0 }).withMessage('Cantidad debe ser mayor a 0'),
  body('productos.*.precio_unitario').isDecimal().withMessage('Precio unitario requerido')
];

const validarConfirmarVenta = [
  param('id').isInt({ gt: 0 }).withMessage('ID de venta inválido')
];

const validarAgregarProductoVenta = [
  param('id').isInt({ gt: 0 }).withMessage('ID de venta inválido'),
  body('productos').isArray({ min: 1 }).withMessage('Productos requeridos'),
  body('productos.*.Producto_id').isInt({ gt: 0 }).withMessage('Producto requerido'),
  body('productos.*.cantidad').isInt({ gt: 0 }).withMessage('Cantidad debe ser mayor a 0')
];

const validarQuitarProductoVenta = [
  param('id').isInt({ gt: 0 }).withMessage('ID de venta inválido'),
  param('idProducto').isInt({ gt: 0 }).withMessage('ID de producto inválido')
];

const validarListarVentas = [
  query('page').optional().isInt({ gt: 0 }).withMessage('Página inválida'),
  query('limit').optional().isInt({ gt: 0 }).withMessage('Límite inválido'),
  query('desde').optional().isISO8601().withMessage('Fecha desde inválida'),
  query('hasta').optional().isISO8601().withMessage('Fecha hasta inválida'),
  query('cliente').optional().isInt({ gt: 0 }).withMessage('ID de cliente inválido'),
  query('estado').optional().isIn(['en_proceso', 'confirmada', 'anulada']),
  query('q').optional().isString()
];

const validarAnularVenta = [
  param('id').isInt({ gt: 0 }).withMessage('ID de venta inválido'),
  body('motivo').notEmpty().withMessage('Motivo de anulación requerido')
];

const validarFacturarPedido = [
  param('id').isInt({ gt: 0 }).withMessage('ID de pedido inválido')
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
