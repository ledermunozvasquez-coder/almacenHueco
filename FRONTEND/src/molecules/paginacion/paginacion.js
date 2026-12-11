/** Molécula paginación: actualiza el texto y los botones según meta { page, limit, total }. */
export function actualizarPaginacion(nav, meta) {
  if (!nav) return;
  const pagina = Number(meta?.page) || 1;
  const limite = Number(meta?.limit) || 10;
  const total = Number(meta?.total) || 0;
  const paginas = Math.max(1, Math.ceil(total / limite));
  nav.querySelector('[data-pagina-texto]').textContent = `Página ${pagina} de ${paginas} · ${total} registros`;
  nav.querySelector('[data-pagina="anterior"]').disabled = pagina <= 1;
  nav.querySelector('[data-pagina="siguiente"]').disabled = pagina >= paginas;
  nav.hidden = !meta || total === 0;
}

export function alCambiarPagina(nav, callback) {
  if (!nav) return;
  nav.addEventListener('click', (evento) => {
    const boton = evento.target.closest('[data-pagina]');
    if (boton && !boton.disabled) callback(boton.dataset.pagina === 'siguiente' ? 1 : -1);
  });
}
