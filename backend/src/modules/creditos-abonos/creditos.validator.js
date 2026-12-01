/**
 * Validadores para créditos usando express-validator.
 */

const { body, param, query } = require('express-validator');

const validarCrearCredito = [
  body('Clientes_id').isInt({ min: 1 }).withMessage('Cliente requerido'),
  body('cupo_maximo').isDecimal().custom(value => Number(value) > 0).withMessage('Cupo máximo debe ser mayor a 0'),
  body('fecha_inicio').isISO8601().withMessage('Fecha de inicio requerida'),
  body('plazo_meses').isInt({ min: 1, max: 24 }).withMessage('Plazo en meses debe estar entre 1 y 24'),
  body('condiciones').isString().notEmpty().isLength({ max: 500 })
    .withMessage('Condiciones requeridas (máximo 500 caracteres)'),
  body('dia_pago').isInt({ min: 1, max: 28 }).withMessage('Día de pago entre 1 y 28')
];

const validarCambiarEstadoCredito = [
  param('id').isInt({ min: 1 }).withMessage('ID de crédito inválido'),
  body('estado').isIn(['habilitado', 'vencido', 'finalizado']).withMessage('Estado inválido'),
  body('motivo').optional().isString()
];

const validarAnularCredito = [
  param('id').isInt({ min: 1 }).withMessage('ID de crédito inválido'),
  body('motivo_anulacion').notEmpty().withMessage('Motivo de anulación requerido')
];

const validarListarCreditos = [
  query('page').optional().isInt({ min: 1 }).withMessage('Página inválida'),
  query('limit').optional().isInt({ min: 1 }).withMessage('Límite inválido'),
  query('estado').optional().isIn(['habilitado', 'vencido', 'finalizado', 'anulado']),
  query('sort').optional().isIn(['fecha', 'valor', 'estado']),
  query('criterio').optional().isIn(['cliente', 'codigo', 'fecha', 'estado', 'cupo']),
  query('q').optional().isString()
];

const validarCreditosPorVencer = [
  query('dias').optional().isInt({ min: 1 }).withMessage('Días inválidos')
];

module.exports = {
  validarCrearCredito,
  validarCambiarEstadoCredito,
  validarAnularCredito,
  validarListarCreditos,
  validarCreditosPorVencer
};
