/** Molécula enlace de navegación: oculta enlaces no permitidos y marca el activo. */
export function prepararEnlaces(raiz, usuario) {
  const actual = window.location.pathname.split('/').pop();
  raiz.querySelectorAll('.molecule-nav-item[href]').forEach((enlace) => {
    const roles = (enlace.dataset.roles || '').split(',').filter(Boolean);
    enlace.hidden = roles.length > 0 && !roles.includes(usuario?.rol);
    const activo = enlace.getAttribute('href').split('/').pop() === actual;
    enlace.classList.toggle('molecule-nav-item--active', activo);
    if (activo) enlace.setAttribute('aria-current', 'page');
    else enlace.removeAttribute('aria-current');
  });
  // Una sección sin ningún enlace visible no muestra su título.
  raiz.querySelectorAll('.o-sidebar__section').forEach((seccion) => {
    seccion.hidden = !seccion.querySelector('.molecule-nav-item:not([hidden])');
  });
}
