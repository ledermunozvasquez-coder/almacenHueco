/**
 * Conversión y validación de fechas.
 * Usa zona horaria America/Bogota como fuente de verdad.
 * Formato ISO-8601 para intercambio y DATETIME para MySQL.
 */

const ZONA_HORARIA = 'America/Bogota';

/**
 * Valida si una cadena es una fecha ISO-8601 válida.
 * @param {string} fechaISO
 * @returns {boolean}
 */
function esFechaISOValida(fechaISO) {
  if (typeof fechaISO !== 'string') return false;
  const d = new Date(fechaISO);
  return !Number.isNaN(d.getTime()) && fechaISO.length > 0;
}

/**
 * Convierte una fecha a cadena ISO-8601.
 * @param {Date|string} fecha
 * @returns {string|null}
 */
function aFechaISO(fecha) {
  if (!fecha) return null;
  const d = new Date(fecha);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

/**
 * Convierte una fecha al formato DATETIME de MySQL (YYYY-MM-DD HH:mm:ss)
 * usando la zona horaria local del servidor como referencia.
 * @param {Date|string} fecha
 * @returns {string|null}
 */
function aFechaMySQL(fecha) {
  if (!fecha) return null;
  const d = new Date(fecha);
  if (Number.isNaN(d.getTime())) return null;
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/**
 * Verifica si una fecha es futura respecto a ahora.
 * @param {Date|string} fecha
 * @returns {boolean}
 */
function esFechaFutura(fecha) {
  const d = new Date(fecha);
  return d > new Date();
}

/**
 * Calcula la edad a partir de una fecha de nacimiento.
 * @param {Date|string} fechaNacimiento
 * @returns {number|null}
 */
function calcularEdad(fechaNacimiento) {
  const nacimiento = new Date(fechaNacimiento);
  if (Number.isNaN(nacimiento.getTime())) return null;
  const hoy = new Date();
  let edad = hoy.getFullYear() - nacimiento.getFullYear();
  const m = hoy.getMonth() - nacimiento.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) {
    edad -= 1;
  }
  return edad;
}

/**
 * Fecha y hora actual en formato ISO-8601.
 * @returns {string}
 */
function ahoraISO() {
  return new Date().toISOString();
}

module.exports = {
  ZONA_HORARIA,
  esFechaISOValida,
  aFechaISO,
  aFechaMySQL,
  esFechaFutura,
  calcularEdad,
  ahoraISO,
};
