/**
 * Validadores para permisos — Spec 001.
 */

const { query } = require('express-validator');

const validarListarPermisos = [
  query('page').optional().isInt({ min: 1 }).withMessage('Página inválida'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Límite inválido'),
  query('q').optional().isString(),
];

module.exports = {
  validarListarPermisos,
};
