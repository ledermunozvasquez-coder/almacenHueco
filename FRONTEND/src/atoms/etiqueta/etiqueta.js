/** Átomo etiqueta: marca como obligatorias las etiquetas de controles required. */
export function marcarObligatorias(raiz) {
  raiz.querySelectorAll('label.atom-label[for]').forEach((etiqueta) => {
    const control = raiz.querySelector(`#${CSS.escape(etiqueta.htmlFor)}`);
    etiqueta.classList.toggle('atom-label--obligatoria', Boolean(control?.required));
  });
}
