/** Molécula alerta: muestra un mensaje de éxito, error o información. */
const TIPOS = ['success', 'error', 'info'];
const ICONOS = { success: '✓', error: '!', info: 'i' };

export function mostrarAlerta(alerta, tipo, mensaje) {
  if (!alerta) return;
  alerta.classList.remove(...TIPOS.map((t) => `molecule-alert--${t}`));
  alerta.classList.add(`molecule-alert--${tipo}`);
  alerta.setAttribute('role', tipo === 'error' ? 'alert' : 'status');
  const icono = alerta.querySelector('.molecule-alert__icon');
  if (icono) icono.textContent = ICONOS[tipo];
  alerta.querySelector('[data-alerta-mensaje]').textContent = mensaje;
  alerta.hidden = false;
}

export function ocultarAlerta(alerta) {
  if (alerta) alerta.hidden = true;
}

/** Traduce un ErrorApi a un mensaje para el usuario (401/403/404/409/422/5xx). */
export function mensajeDeError(error) {
  if (!error) return 'Ocurrió un error inesperado.';
  if (error.status === 403) return `No tiene permisos para realizar esta acción. (${error.code})`;
  if (error.status === 0) return error.message;
  if (error.status >= 500) return `${error.message} (código ${error.status} · ${error.code})`;
  return `${error.message}${error.code ? ` (${error.code})` : ''}`;
}

export function mostrarError(alerta, error) {
  mostrarAlerta(alerta, 'error', mensajeDeError(error));
}
