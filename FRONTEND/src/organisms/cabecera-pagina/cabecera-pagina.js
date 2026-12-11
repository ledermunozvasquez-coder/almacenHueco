/** Organismo cabecera de página: sincroniza el título del documento con el h1. */
export function prepararCabecera(raiz) {
  const titulo = raiz.querySelector('.o-page-header__title');
  if (titulo) document.title = `${titulo.textContent.trim()} · Fashion Core`;
  return titulo?.textContent.trim();
}
