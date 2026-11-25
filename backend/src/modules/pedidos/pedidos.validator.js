/**
 * Validadores para pedidos usando express-validator.
 * Reglas de validación por endpoint según Spec 009.
 */

const { body, param, query } = require('express-validator');

const validarCrearPedido = [
  body('Clientes_id').isInt({ gt: 0 }).withMessage('Cliente requerido'),
  body('Usuario_id').isInt({ gt: 0 }).withMessage('Usuario requerido'),
  body('metodo_pago').isIn(['efectivo', 'transferencia', 'credito'])
    .withMessage('Método de pago inválido'),
  body('subtotal').isDecimal().withMessage('Subtotal requerido'),
  body('iva').isDecimal().withMessage('IVA requerido'),
  body('total').isDecimal({ gt: 0 }).withMessage('Total debe ser mayor a 0'),
  body('detalles').isArray({ min: 1 }).withMessage('Al menos un producto requerido'),
  body('detalles.*.Producto_id').isInt({ gt: 0 }).withMessage('Producto requerido'),
  body('detalles.*.cantidad').isInt({ gt: 0 }).withMessage('Cantidad debe ser mayor a 0'),
  body('detalles.*.precio_unitario').isDecimal().withMessage('Precio unitario requerido'),
  body('detalles.*.precio_total').isDecimal().withMessage('Precio total requerido')
];

const validarAgregarProducto = [
  param('id').isInt({ gt: 0 }).withMessage('ID de pedido inválido'),
  body('productos').isArray({ min: 1 }).withMessage('Productos requeridos'),
  body('productos.*.Producto_id').isInt({ gt: 0 }).withMessage('Producto requerido'),
  body('productos.*.cantidad').isInt({ gt: 0 }).withMessage('Cantidad debe ser mayor a 0')
];

const validarQuitarProducto = [
  param('id').isInt({ gt: 0 }).withMessage('ID de pedido inválido'),
  param('idProducto').isInt({ gt: 0 }).withMessage('ID de producto inválido')
];

const validarCambiarEstado = [
  param('id').isInt({ gt: 0 }).withMessage('ID de pedido inválido'),
  body('estado').isIn(['pendiente', 'confirmado', 'preparando', 'entregado', 'enviado', 'anulado'])
    .withMessage('Estado inválido')
];

const validarAnularPedido = [
  param('id').isInt({ gt: 0 }).withMessage('ID de pedido inválido'),
  body('motivo_anulacion').notEmpty().withMessage('Motivo de anulación requerido')
];

const validarRegistrarEnvio = [
  param('id').isInt({ gt: 0 }).withMessage('ID de pedido inválido'),
  body('transportadora').notEmpty().withMessage('Transportadora requerida'),
  body('numero_guia').notEmpty().withMessage('Número de guía requerido')
];

const validarListarPedidos = [
  query('page').optional().isInt({ gt: 0 }).withMessage('Página inválida'),
  query('limit').optional().isInt({ gt: 0 }).withMessage('Límite inválido'),
  query('estado').optional().isIn(['pendiente', 'confirmado', 'preparando', 'entregado', 'enviado', 'anulado']),
  query('q').optional().isString(),
  query('desde').optional().isISO8601().withMessage('Fecha desde inválida'),
  query('hasta').optional().isISO8601().withMessage('Fecha hasta inválida'),
  query('cliente').optional().isInt({ gt: 0 }).withMessage('ID de cliente inválido')
];

const validarObtenerPedidosVencidos = [
  query('horas').optional().isInt({ gt: 0 }).withMessage('Horas inválidas')
];

module.exports = {
  validarCrearPedido,
  validarAgregarProducto,
  validarQuitarProducto,
  validarCambiarEstado,
  validarAnularPedido,
  validarRegistrarEnvio,
  validarListarPedidos,
  validarObtenerPedidosVencidos
};
