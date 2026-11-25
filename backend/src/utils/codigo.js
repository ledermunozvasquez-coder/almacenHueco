/**
 * Generación de códigos consecutivos para documentos.
 * Los códigos se generan en el servidor para evitar duplicados.
 */

const prefixes = {
  pedido: 'PED',
  credito: 'CRE',
  abono: 'ABO',
  venta: 'VEN',
};

function generarCodigo(tipo, numero) {
  const prefix = prefixes[tipo] || 'DOC';
  const strNumero = String(numero).padStart(6, '0');
  return `${prefix}-${strNumero}`;
}

module.exports = { generarCodigo, prefixes };
