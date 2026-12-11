/** Átomo campo de entrada: marca o desmarca el estado inválido. */
export function marcarInvalido(control, invalido) {
  if (!control) return;
  control.classList.toggle('atom-input--error', invalido);
  if (invalido) control.setAttribute('aria-invalid', 'true');
  else control.removeAttribute('aria-invalid');
}
