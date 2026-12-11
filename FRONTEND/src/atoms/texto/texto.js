/** Átomo texto: asigna textContent con un valor de respaldo. */
export function establecerTexto(elemento, valor, respaldo = '—') {
  if (elemento) elemento.textContent = valor === null || valor === undefined || valor === '' ? respaldo : String(valor);
}
