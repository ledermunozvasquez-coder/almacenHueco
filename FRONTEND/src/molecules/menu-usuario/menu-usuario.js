import { establecerIniciales } from '../../atoms/avatar/avatar.js';

/** Molécula menú de usuario: muestra nombre y rol; abre/cierra el menú; cierra sesión. */
export function prepararMenuUsuario(raiz, usuario, alCerrarSesion) {
  const contenedor = raiz.querySelector('[data-menu-usuario]');
  if (!contenedor) return;
  const nombre = [usuario?.nombre, usuario?.apellido].filter(Boolean).join(' ');
  contenedor.querySelector('[data-usuario-nombre]').textContent = nombre || usuario?.correo || '';
  contenedor.querySelector('[data-usuario-rol]').textContent = usuario?.rol || '';
  establecerIniciales(contenedor.querySelector('[data-usuario-avatar]'), nombre);
  const boton = contenedor.querySelector('[data-menu-usuario-boton]');
  const lista = contenedor.querySelector('[data-menu-usuario-lista]');
  boton.addEventListener('click', () => {
    const abierto = lista.classList.toggle('molecule-user-dropdown__menu--open');
    boton.setAttribute('aria-expanded', String(abierto));
  });
  document.addEventListener('click', (evento) => {
    if (!contenedor.contains(evento.target)) {
      lista.classList.remove('molecule-user-dropdown__menu--open');
      boton.setAttribute('aria-expanded', 'false');
    }
  });
  contenedor.querySelector('[data-accion="cerrar-sesion"]').addEventListener('click', alCerrarSesion);
}
