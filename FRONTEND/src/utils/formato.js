/** Formateadores de presentación (solo devuelven texto). */
const moneda = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
const numero = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 });

export function formatearMoneda(valor) {
  if (valor === null || valor === undefined || valor === '') return '—';
  return moneda.format(Number(valor));
}

export function formatearNumero(valor) {
  if (valor === null || valor === undefined || valor === '') return '—';
  return numero.format(Number(valor));
}

export function formatearFecha(valor) {
  if (!valor) return '—';
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return String(valor);
  return fecha.toLocaleDateString('es-CO', { year: 'numeric', month: 'short', day: '2-digit' });
}

export function formatearFechaHora(valor) {
  if (!valor) return '—';
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return String(valor);
  return fecha.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
}

export function formatearPorcentaje(valor) {
  if (valor === null || valor === undefined || valor === 'N/A') return 'N/A';
  return `${numero.format(Number(valor))} %`;
}

export function formatearTexto(valor) {
  if (valor === null || valor === undefined || valor === '') return '—';
  if (typeof valor === 'boolean') return valor ? 'Sí' : 'No';
  return String(valor);
}

export const FORMATEADORES = {
  moneda: formatearMoneda,
  numero: formatearNumero,
  fecha: formatearFecha,
  'fecha-hora': formatearFechaHora,
  porcentaje: formatearPorcentaje,
  texto: formatearTexto,
};
