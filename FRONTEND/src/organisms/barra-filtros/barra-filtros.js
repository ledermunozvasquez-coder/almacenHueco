import { leerFormulario } from '../../utils/formulario.js';

/** Organismo barra de filtros: entrega los filtros al enviar, al cambiar un select o al limpiar. */
export function prepararFiltros(formulario, callback) {
  if (!formulario) return;
  let temporizador;
  const notificar = () => callback(leerFormulario(formulario));
  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    notificar();
  });
  formulario.addEventListener('change', (evento) => {
    if (evento.target.matches('select, input[type="date"], input[type="month"]')) notificar();
  });
  formulario.addEventListener('input', (evento) => {
    if (evento.target.type !== 'search') return;
    clearTimeout(temporizador);
    temporizador = setTimeout(notificar, 400);
  });
  formulario.addEventListener('reset', () => setTimeout(notificar));
}
