/** Molécula tarjeta de indicador: valor principal y tendencia (up/down/neutral). */
export function establecerIndicador(tarjeta, { valor, tendencia = '', direccion = 'neutral' }) {
  tarjeta.querySelector('[data-indicador-valor]').textContent = valor;
  const elemento = tarjeta.querySelector('[data-indicador-tendencia]');
  if (!elemento) return;
  elemento.textContent = tendencia;
  elemento.classList.remove('molecule-stat-card__trend--up', 'molecule-stat-card__trend--down', 'molecule-stat-card__trend--neutral');
  elemento.classList.add(`molecule-stat-card__trend--${direccion}`);
}
