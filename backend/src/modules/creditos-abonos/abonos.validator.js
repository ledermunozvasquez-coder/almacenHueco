/**
 * Validadores para abonos usando express-validator.
 */

const { body, param, query } = require('express-validator');

const validarCrearAbono = [
  body('monto').isDecimal({ gt: 0 }).withMessage('Monto debe ser mayor a 0'),
  body('metodo_pago').isIn(['efectivo', 'transferencia']).withMessage('Método de pago inválido'),
  body('soporte_url').optional().isString(),
  body('nota_credito').optional().isString()
];

const validarVerificarAbono = [
  param('id').isInt({ gt: 0 }).withMessage('ID de abono inválido'),
  body('estado').isIn(['pagado', 'anulado']).withMessage('Estado inválido'),
  body('motivo').optional().isString()
];

const validarAnularAbono = [
  param('id').isInt({ gt: 0 }).withMessage('ID de abono inválido'),
  body('motivo_anulacion').notEmpty().withMessage('Motivo de anulación requerido')
];

const validarListarAbonos = [
  query('page').optional().isInt({ gt: 0 }).withMessage('Página inválida'),
  query('limit').optional().isInt({ gt: 0 }).withMessage('Límite inválido'),
  query('cliente').optional().isInt({ gt: 0 }).withMessage('ID de cliente inválido'),
  query('estado').optional().isIn(['pendiente', 'pagado', 'anulado']),
  query('q').optional().isString()
];

module.exports = {
  validarCrearAbono,
  validarVerificarAbono,
  validarAnularAbono,
  validarListarAbonos
};
