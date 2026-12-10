import { prepararEnlaces } from '../../molecules/enlace-navegacion/enlace-navegacion.js';

/** Organismo menú lateral: filtra por rol y abre/cierra en móviles. */
export function prepararMenuLateral(raiz, usuario) {
  const menu = raiz.querySelector('[data-menu-lateral]');
  const capa = raiz.querySelector('.o-mobile-sidebar-overlay');
  if (!menu) return;
  prepararEnlaces(menu, usuario);
  const cerrar = () => {
    menu.classList.remove('sidebar--open');
    capa?.classList.remove('open');
    raiz.querySelector('[data-accion="abrir-menu"]')?.setAttribute('aria-expanded', 'false');
  };
  raiz.querySelector('[data-accion="abrir-menu"]')?.addEventListener('click', (evento) => {
    const abierto = menu.classList.toggle('sidebar--open');
    capa?.classList.toggle('open', abierto);
    evento.currentTarget.setAttribute('aria-expanded', String(abierto));
  });
  capa?.addEventListener('click', cerrar);
  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape') cerrar();
  });
}
