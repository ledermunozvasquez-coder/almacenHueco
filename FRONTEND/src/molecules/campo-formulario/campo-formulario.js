import { marcarInvalido } from '../../atoms/campo-entrada/campo-entrada.js';

/** Molécula campo de formulario: muestra y limpia el mensaje de error. */
export function mostrarErrorCampo(contenedor, mensaje) {
  contenedor.classList.add('molecule-form-field--error');
  const error = contenedor.querySelector('[data-error]');
  if (error) {
    error.textContent = mensaje;
    error.hidden = false;
  }
  marcarInvalido(contenedor.querySelector('input, select, textarea'), true);
}

export function limpiarErrorCampo(contenedor) {
  contenedor.classList.remove('molecule-form-field--error');
  const error = contenedor.querySelector('[data-error]');
  if (error) {
    error.textContent = '';
    error.hidden = true;
  }
  marcarInvalido(contenedor.querySelector('input, select, textarea'), false);
}
