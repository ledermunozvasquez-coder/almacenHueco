/**
 * Validadores para pedidos usando express-validator.
 * Reglas de validación por endpoint según Spec 009.
 */

const { body, param, query } = require('express-validator');

const validarCrearPedido = [
  body('Clientes_id').isInt({ min: 1 }).withMessage('Cliente requerido'),
  body('metodo_pago').isIn(['efectivo', 'transferencia', 'credito'])
    .withMessage('Método de pago inválido'),
  body('subtotal').isDecimal().custom(value => Number(value) >= 0).withMessage('Subtotal inválido'),
  body('iva').isDecimal().custom(value => Number(value) >= 0).withMessage('IVA inválido'),
  body('total').isDecimal().custom(value => Number(value) > 0).withMessage('Total debe ser mayor a 0'),
  body('detalles').isArray({ min: 1 }).withMessage('Al menos un producto requerido'),
  body('detalles.*.Producto_id').isInt({ min: 1 }).withMessage('Producto requerido'),
  body('detalles.*.cantidad').isInt({ min: 1 }).withMessage('Cantidad debe ser mayor a 0'),
  body('detalles.*.precio_unitario').isDecimal()
    .custom(value => Number(value) > 0).withMessage('Precio unitario debe ser mayor a 0'),
  body('detalles.*.precio_total').isDecimal()
    .custom(value => Number(value) > 0).withMessage('Precio total debe ser mayor a 0')
];

/**
 * Validador para POST /api/v1/clientes/me/pedidos (HU-68).
 * El cliente y el usuario se autocompletan desde el token de autenticación,
 * por tanto no se exigen en el cuerpo de la petición.
 */
const validarCrearPedidoCliente = [
  body('metodo_pago').isIn(['efectivo', 'transferencia', 'credito'])
    .withMessage('Método de pago inválido'),
  body('subtotal').isDecimal().custom(value => Number(value) >= 0).withMessage('Subtotal inválido'),
  body('iva').isDecimal().custom(value => Number(value) >= 0).withMessage('IVA inválido'),
  body('total').isDecimal().custom(value => Number(value) > 0).withMessage('Total debe ser mayor a 0'),
  body('detalles').isArray({ min: 1 }).withMessage('Al menos un producto requerido'),
  body('detalles.*.Producto_id').isInt({ min: 1 }).withMessage('Producto requerido'),
  body('detalles.*.cantidad').isInt({ min: 1 }).withMessage('Cantidad debe ser mayor a 0'),
  body('detalles.*.precio_unitario').isDecimal()
    .custom(value => Number(value) > 0).withMessage('Precio unitario debe ser mayor a 0'),
  body('detalles.*.precio_total').isDecimal()
    .custom(value => Number(value) > 0).withMessage('Precio total debe ser mayor a 0')
];

const validarAgregarProducto = [
  param('id').isInt({ min: 1 }).withMessage('ID de pedido inválido'),
  body('productos').isArray({ min: 1 }).withMessage('Productos requeridos'),
  body('productos.*.Producto_id').isInt({ min: 1 }).withMessage('Producto requerido'),
  body('productos.*.cantidad').isInt({ min: 1 }).withMessage('Cantidad debe ser mayor a 0')
];

const validarQuitarProducto = [
  param('id').isInt({ min: 1 }).withMessage('ID de pedido inválido'),
  param('idProducto').isInt({ min: 1 }).withMessage('ID de producto inválido')
];

const validarCambiarEstado = [
  param('id').isInt({ min: 1 }).withMessage('ID de pedido inválido'),
  body('estado').isIn(['pendiente', 'confirmado', 'preparando', 'entregado', 'enviado', 'anulado'])
    .withMessage('Estado inválido')
];

const validarAnularPedido = [
  param('id').isInt({ min: 1 }).withMessage('ID de pedido inválido'),
  body('motivo_anulacion').notEmpty().withMessage('Motivo de anulación requerido')
];

const validarRegistrarEnvio = [
  param('id').isInt({ min: 1 }).withMessage('ID de pedido inválido'),
  body('transportadora').notEmpty().withMessage('Transportadora requerida'),
  body('numero_guia').notEmpty().withMessage('Número de guía requerido')
];

const validarListarPedidos = [
  query('page').optional().isInt({ min: 1 }).withMessage('Página inválida'),
  query('limit').optional().isInt({ min: 1 }).withMessage('Límite inválido'),
  query('estado').optional().isIn(['pendiente', 'confirmado', 'preparando', 'entregado', 'enviado', 'anulado']),
  query('q').optional().isString(),
  query('desde').optional().isISO8601().withMessage('Fecha desde inválida'),
  query('hasta').optional().isISO8601().withMessage('Fecha hasta inválida'),
  query('cliente').optional().isInt({ min: 1 }).withMessage('ID de cliente inválido')
];

const validarObtenerPedidosVencidos = [
  query('horas').optional().isInt({ min: 1 }).withMessage('Horas inválidas')
];

module.exports = {
  validarCrearPedido,
  validarCrearPedidoCliente,
  validarAgregarProducto,
  validarQuitarProducto,
  validarCambiarEstado,
  validarAnularPedido,
  validarRegistrarEnvio,
  validarListarPedidos,
  validarObtenerPedidosVencidos
};
