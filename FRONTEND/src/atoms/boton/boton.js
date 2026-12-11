/** Átomo botón: estado de carga accesible (deshabilita y cambia el texto). */
export function establecerCargando(boton, cargando, textoCargando = 'Procesando…') {
  if (!boton) return;
  if (cargando) {
    boton.dataset.textoOriginal = boton.textContent;
    boton.textContent = textoCargando;
    boton.disabled = true;
    boton.setAttribute('aria-busy', 'true');
  } else {
    if (boton.dataset.textoOriginal) boton.textContent = boton.dataset.textoOriginal;
    boton.disabled = false;
    boton.removeAttribute('aria-busy');
  }
}
