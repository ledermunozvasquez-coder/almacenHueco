/** Átomo insignia: traduce un estado de la API a texto + variante de color. */
const VARIANTES = {
  success: ['activo', 'activa', 'habilitado', 'pagado', 'entregado', 'registrada', 'activa', 'aprobado', 'finalizado', 'vigente'],
  danger: ['inactivo', 'inactiva', 'anulado', 'anulada', 'vencido', 'rechazado', 'bloqueado'],
  warning: ['pendiente', 'preparando', 'por vencer', 'borrador'],
  info: ['confirmado', 'confirmada', 'enviado', 'en camino'],
};
const CLASES = ['success', 'danger', 'warning', 'info', 'neutral'].map((v) => `atom-badge--${v}`);

export function varianteDeEstado(estado) {
  const normalizado = String(estado ?? '').trim().toLowerCase();
  return Object.keys(VARIANTES).find((variante) => VARIANTES[variante].includes(normalizado)) || 'neutral';
}

export function pintarEstado(elemento, estado) {
  elemento.classList.add('atom-badge');
  elemento.classList.remove(...CLASES);
  elemento.classList.add(`atom-badge--${varianteDeEstado(estado)}`);
  elemento.textContent = estado === null || estado === undefined || estado === '' ? '—' : String(estado).replace(/_/g, ' ');
}
