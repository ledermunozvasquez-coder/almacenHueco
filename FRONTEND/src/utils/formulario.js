import { mostrarErrorCampo, limpiarErrorCampo } from '../molecules/campo-formulario/campo-formulario.js';
import { mostrarError, ocultarAlerta } from '../molecules/alerta/alerta.js';
import { establecerCargando } from '../atoms/boton/boton.js';

/**
 * Lee un formulario y devuelve un objeto listo para la API.
 * data-tipo en cada control: numero | entero | booleano | texto (por defecto).
 * Los campos vacíos se omiten, salvo data-enviar-nulo (envía null).
 */
export function leerFormulario(formulario) {
  const datos = {};
  formulario.querySelectorAll('input[name], select[name], textarea[name]').forEach((control) => {
    if (control.disabled || control.closest('[data-ignorar]')) return;
    const tipo = control.dataset.tipo || 'texto';
    if (tipo === 'booleano') {
      datos[control.name] = control.checked;
      return;
    }
    const valor = control.value.trim();
    if (valor === '') {
      if ('enviarNulo' in control.dataset) datos[control.name] = null;
      return;
    }
    datos[control.name] = tipo === 'numero' || tipo === 'entero' ? Number(valor) : valor;
  });
  return datos;
}

/** Textos que bases anteriores guardaron en lugar del código que usa el formulario. */
const CODIGOS_DOCUMENTO = {
  cédula: 'CC',
  cedula: 'CC',
  'cédula de ciudadanía': 'CC',
  'cédula de extranjería': 'CE',
  pasaporte: 'PAS',
};

/** Carga los datos de un registro en los controles del formulario. */
export function cargarFormulario(formulario, datos) {
  formulario.querySelectorAll('input[name], select[name], textarea[name]').forEach((control) => {
    const valor = datos[control.dataset.origen || control.name];
    if (control.type === 'checkbox') {
      control.checked = valor === true || valor === 1 || valor === 'activo';
    } else if (control.type === 'date' && valor) {
      control.value = String(valor).slice(0, 10);
    } else if (control.name.startsWith('tipo_documento') && valor) {
      control.value = CODIGOS_DOCUMENTO[String(valor).toLowerCase()] ?? valor;
    } else if (control.type !== 'password') {
      control.value = valor ?? '';
    }
  });
}

export function limpiarErrores(formulario) {
  formulario.querySelectorAll('.molecule-form-field').forEach(limpiarErrorCampo);
}

/**
 * Pinta los errores 422 de la API ({ details: [{ campo, mensaje }] }) junto a
 * cada campo. Devuelve true si al menos un error se asoció a un campo.
 */
export function mostrarErroresApi(formulario, error) {
  limpiarErrores(formulario);
  const detalles = Array.isArray(error?.details) ? error.details : error?.details?.campo ? [error.details] : [];
  let asociados = 0;
  detalles.forEach(({ campo, mensaje }) => {
    const nombre = String(campo || '').split(/[.[]/)[0];
    const control = formulario.querySelector(`[name="${CSS.escape(nombre)}"]`);
    const contenedor = control?.closest('.molecule-form-field');
    if (contenedor) {
      mostrarErrorCampo(contenedor, mensaje || error.message);
      asociados += 1;
    }
  });
  return asociados > 0;
}

/**
 * Maneja el envío de un formulario fijo de la página (sin diálogo):
 * valida en el navegador, deshabilita el botón, llama a accion(datos) y
 * pinta los errores de la API por campo y en la alerta.
 */
export function manejarEnvio(formulario, { alerta, accion, textoCargando = 'Enviando…', validar }) {
  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    ocultarAlerta(alerta);
    limpiarErrores(formulario);
    const mensajeLocal = validar?.(formulario);
    if (mensajeLocal) {
      mostrarError(alerta, { message: mensajeLocal, status: 422, code: 'VALIDACION_LOCAL' });
      return;
    }
    if (!formulario.checkValidity()) {
      formulario.reportValidity();
      return;
    }
    const boton = formulario.querySelector('button[type="submit"]');
    establecerCargando(boton, true, textoCargando);
    try {
      await accion(leerFormulario(formulario));
    } catch (error) {
      mostrarErroresApi(formulario, error);
      mostrarError(alerta, error);
    } finally {
      establecerCargando(boton, false);
    }
  });
}
