/**
 * Validadores para créditos usando express-validator.
 */

const { body, param, query } = require('express-validator');

const validarCrearCredito = [
  body('Clientes_id').isInt({ gt: 0 }).withMessage('Cliente requerido'),
  body('cupo_maximo').isDecimal({ gt: 0 }).withMessage('Cupo máximo requerido'),
  body('cuotas').isInt({ gt: 0 }).withMessage('Cuotas requeridas'),
  body('fecha_inicio').isISO8601().withMessage('Fecha de inicio requerida'),
  body('plazo_meses').isInt({ gt: 0 }).withMessage('Plazo en meses requerido'),
  body('condiciones').optional().isString(),
  body('dia_pago').optional().isInt({ min: 1, max: 28 }).withMessage('Día de pago entre 1 y 28')
];

const validarCambiarEstadoCredito = [
  param('id').isInt({ gt: 0 }).withMessage('ID de crédito inválido'),
  body('estado').isIn(['habilitado', 'vencido', 'finalizado', 'anulado']).withMessage('Estado inválido'),
  body('motivo').optional().isString()
];

const validarAnularCredito = [
  param('id').isInt({ gt: 0 }).withMessage('ID de crédito inválido'),
  body('motivo_anulacion').notEmpty().withMessage('Motivo de anulación requerido')
];

const validarListarCreditos = [
  query('page').optional().isInt({ gt: 0 }).withMessage('Página inválida'),
  query('limit').optional().isInt({ gt: 0 }).withMessage('Límite inválido'),
  query('estado').optional().isIn(['habilitado', 'vencido', 'finalizado', 'anulado']),
  query('sort').optional().isIn(['fecha', 'valor', 'estado']),
  query('criterio').optional().isIn(['cliente', 'codigo', 'fecha', 'estado', 'cupo']),
  query('q').optional().isString()
];

const validarCreditosPorVencer = [
  query('dias').optional().isInt({ gt: 0 }).withMessage('Días inválidos')
];

module.exports = {
  validarCrearCredito,
  validarCambiarEstadoCredito,
  validarAnularCredito,
  validarListarCreditos,
  validarCreditosPorVencer
};
