/**
 * Validadores para indicadores de desempeño usando express-validator.
 */

const { query } = require('express-validator');

function esFechaCalendario(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [anio, mes, dia] = value.split('-').map(Number);
  if (anio < 1000) {
    return false;
  }
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return fecha.getUTCFullYear() === anio
    && fecha.getUTCMonth() === mes - 1
    && fecha.getUTCDate() === dia;
}

function esMesCalendario(value) {
  if (typeof value !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    return false;
  }
  return Number(value.slice(0, 4)) >= 1000;
}

function validarPeriodos(value) {
  const periodos = Array.isArray(value) ? value : [value];
  if (periodos.length < 2) {
    throw new Error('Debe indicar al menos dos periodos mensuales');
  }
  if (!periodos.every(esMesCalendario)) {
    throw new Error('Cada periodo debe ser un mes válido en formato YYYY-MM');
  }
  if (new Set(periodos).size !== periodos.length) {
    throw new Error('Los periodos no deben repetirse');
  }
  return true;
}

function validarFecha(value) {
  if (!esFechaCalendario(value)) {
    throw new Error('La fecha debe ser válida y usar el formato YYYY-MM-DD');
  }
  return true;
}

function validarHastaNoAnterior(hasta, { req }) {
  if (req.query.desde && hasta && hasta < req.query.desde) {
    throw new Error('La fecha hasta no puede ser anterior a desde');
  }
  return true;
}

const validarRangoFechas = [
  query('desde').optional().custom(validarFecha),
  query('hasta').optional().custom(validarFecha).custom(validarHastaNoAnterior),
];

const validarVentasComparativo = [
  query('periodos').exists().withMessage('Debe indicar al menos dos periodos'),
  query('periodos').custom(validarPeriodos),
  query('vendedor').optional().isInt({ min: 1 })
    .withMessage('ID de vendedor inválido').toInt(),
];

const validarParetoProductos = [
  ...validarRangoFechas,
  query('vendedor').optional().isInt({ min: 1 })
    .withMessage('ID de vendedor inválido').toInt(),
  query('formato').optional().isIn(['pdf', 'json'])
    .withMessage('Formato inválido'),
];

const validarVentasCategoria = [...validarRangoFechas];

const validarComprasGanancias = [
  query('mes').exists().withMessage('Debe indicar el mes en formato YYYY-MM'),
  query('mes').matches(/^\d{4}-(0[1-9]|1[0-2])$/)
    .withMessage('Mes inválido, usar formato YYYY-MM'),
];

module.exports = {
  esFechaCalendario,
  esMesCalendario,
  validarVentasComparativo,
  validarParetoProductos,
  validarVentasCategoria,
  validarComprasGanancias,
};
