/**
 * Molécula grupo de acciones: oculta los elementos [data-roles] que el rol
 * actual no puede usar y deshabilita sus controles para que no se envíen.
 */
export function aplicarPermisos(raiz, usuario) {
  raiz.querySelectorAll('[data-roles]').forEach((elemento) => {
    if (elemento.classList.contains('molecule-nav-item')) return;
    const roles = elemento.dataset.roles.split(',').filter(Boolean);
    if (roles.length && !roles.includes(usuario?.rol)) {
      elemento.hidden = true;
      elemento.querySelectorAll('input, select, textarea').forEach((control) => { control.disabled = true; });
    }
  });
}
