/**
 * Validadores para indicadores de desempeño usando express-validator.
 * Reglas de validación por endpoint según Spec 012.
 */

const { query } = require('express-validator');

const validarVentasComparativo = [
  query('periodos').optional().isString().withMessage('Periodos debe ser una cadena'),
  query('vendedor').optional().isInt({ gt: 0 }).withMessage('ID de vendedor inválido')
];

const validarParetoProductos = [
  query('desde').optional().isISO8601().withMessage('Fecha desde inválida'),
  query('hasta').optional().isISO8601().withMessage('Fecha hasta inválida'),
  query('vendedor').optional().isInt({ gt: 0 }).withMessage('ID de vendedor inválido'),
  query('formato').optional().isIn(['pdf', 'json']).withMessage('Formato inválido')
];

const validarVentasCategoria = [
  query('desde').optional().isISO8601().withMessage('Fecha desde inválida'),
  query('hasta').optional().isISO8601().withMessage('Fecha hasta inválida')
];

const validarComprasGanancias = [
  query('mes').optional().matches(/^\d{4}-\d{2}$/).withMessage('Mes inválido, usar formato YYYY-MM')
];

module.exports = {
  validarVentasComparativo,
  validarParetoProductos,
  validarVentasCategoria,
  validarComprasGanancias
};