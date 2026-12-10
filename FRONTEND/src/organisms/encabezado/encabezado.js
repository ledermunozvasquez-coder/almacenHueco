import { prepararMenuUsuario } from '../../molecules/menu-usuario/menu-usuario.js';

/** Organismo encabezado: título de la vista y menú del usuario. */
export function prepararEncabezado(raiz, { usuario, titulo, alCerrarSesion }) {
  const etiqueta = raiz.querySelector('[data-titulo-encabezado]');
  if (etiqueta && titulo) etiqueta.textContent = titulo;
  prepararMenuUsuario(raiz, usuario, alCerrarSesion);
}
