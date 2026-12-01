/**
 * Funciones de normalización y limpieza de datos.
 * Evita mass assignment permitiendo solo los campos esperados.
 */

/**
 * Limpia espacios en exceso y elimina caracteres nulos de un texto.
 * @param {string} texto
 * @returns {string}
 */
function limpiarTexto(texto) {
  if (typeof texto !== 'string') return '';
  return texto.trim().replace(/\s+/g, ' ');
}

/**
 * Verifica si un valor está vacío (null, undefined, string vacío o solo espacios).
 * @param {any} valor
 * @returns {boolean}
 */
function estaVacio(valor) {
  if (valor === null || valor === undefined) return true;
  if (typeof valor === 'string') return valor.trim().length === 0;
  return false;
}

/**
 * Convierte un valor a entero o lo devuelve como nulo si no es válido.
 * @param {any} valor
 * @returns {number|null}
 */
function aEnteroONulo(valor) {
  if (estaVacio(valor)) return null;
  const n = parseInt(valor, 10);
  return Number.isNaN(n) ? null : n;
}

/**
 * Convierte un valor a entero positivo o nulo.
 * @param {any} valor
 * @returns {number|null}
 */
function aEnteroPositivoONulo(valor) {
  const n = aEnteroONulo(valor);
  return n !== null && n > 0 ? n : null;
}

/**
 * Filtra un objeto permitiendo solo los campos indicados (previene mass assignment).
 * @param {object} datos
 * @param {string[]} camposPermitidos
 * @returns {object}
 */
function soloCamposPermitidos(datos, camposPermitidos) {
  const resultado = {};
  for (const campo of camposPermitidos) {
    if (Object.prototype.hasOwnProperty.call(datos, campo)) {
      resultado[campo] = datos[campo];
    }
  }
  return resultado;
}

/**
 * Convierte un valor booleano a entero (0 o 1).
 * @param {any} valor
 * @returns {number|null}
 */
function aBanderaEntera(valor) {
  if (estaVacio(valor)) return null;
  return valor === true || valor === 1 || valor === '1' || valor === 'true' ? 1 : 0;
}

module.exports = {
  limpiarTexto,
  estaVacio,
  aEnteroONulo,
  aEnteroPositivoONulo,
  soloCamposPermitidos,
  aBanderaEntera,
};
