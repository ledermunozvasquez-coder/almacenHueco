import { CONFIG } from '../config.js';
import { obtenerToken, limpiarSesion } from './sesion.service.js';

/**
 * Único punto del frontend que llama a fetch() contra la API.
 * - Añade el encabezado Authorization: Bearer <token> si hay sesión.
 * - Desempaqueta el sobre { ok, data, meta, error } de la API.
 * - 401 → borra la sesión y redirige al login (sesión vencida o revocada).
 * - 403 → lanza ErrorApi con code ACCESO_DENEGADO para que la vista lo muestre.
 */
export class ErrorApi extends Error {
  constructor({ status, code, message, details }) {
    super(message || 'Ocurrió un error inesperado');
    this.name = 'ErrorApi';
    this.status = status;
    this.code = code || 'ERROR_DESCONOCIDO';
    this.details = details ?? null;
  }
}

function construirUrl(ruta, consulta) {
  const url = new URL(CONFIG.API_URL.replace(/\/$/, '') + ruta);
  Object.entries(consulta || {}).forEach(([clave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== '') {
      url.searchParams.set(clave, valor);
    }
  });
  return url;
}

function redirigirAlLogin(motivo) {
  limpiarSesion();
  const destino = new URL(CONFIG.RUTA_LOGIN, window.location.href);
  destino.searchParams.set('motivo', motivo);
  window.location.replace(destino.href);
}

async function ejecutar(metodo, ruta, { cuerpo, consulta, binario = false, publica = false } = {}) {
  const token = obtenerToken();
  const encabezados = { Accept: binario ? 'application/pdf' : 'application/json' };
  if (cuerpo !== undefined) encabezados['Content-Type'] = 'application/json';
  if (token && !publica) encabezados.Authorization = `Bearer ${token}`;

  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), CONFIG.TIEMPO_ESPERA_MS);
  let respuesta;
  try {
    respuesta = await fetch(construirUrl(ruta, consulta), {
      method: metodo,
      headers: encabezados,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      signal: controlador.signal,
    });
  } catch (error) {
    throw new ErrorApi({
      status: 0,
      code: error.name === 'AbortError' ? 'TIEMPO_AGOTADO' : 'SIN_CONEXION',
      message: error.name === 'AbortError'
        ? 'El servidor tardó demasiado en responder. Intente de nuevo.'
        : 'No fue posible conectar con el servidor. Verifique que la API esté en ejecución.',
    });
  } finally {
    clearTimeout(temporizador);
  }

  if (respuesta.status === 401 && token && !publica) {
    redirigirAlLogin('sesion-expirada');
    throw new ErrorApi({ status: 401, code: 'TOKEN_INVALIDO', message: 'Su sesión expiró. Inicie sesión de nuevo.' });
  }

  const tipo = respuesta.headers.get('Content-Type') || '';
  if (respuesta.ok && binario && !tipo.includes('application/json')) {
    return { data: await respuesta.blob(), meta: null };
  }

  let sobre = null;
  try {
    sobre = await respuesta.json();
  } catch {
    sobre = null;
  }

  if (!respuesta.ok || !sobre || sobre.ok === false) {
    const error = sobre?.error || {};
    throw new ErrorApi({
      status: respuesta.status,
      code: error.code || (respuesta.status === 403 ? 'ACCESO_DENEGADO' : 'ERROR_HTTP'),
      message: error.message || `La API respondió con el estado ${respuesta.status}`,
      details: error.details,
    });
  }
  return { data: sobre.data, meta: sobre.meta };
}

export const http = {
  get: (ruta, consulta, opciones) => ejecutar('GET', ruta, { ...opciones, consulta }),
  post: (ruta, cuerpo, opciones) => ejecutar('POST', ruta, { ...opciones, cuerpo: cuerpo ?? {} }),
  put: (ruta, cuerpo, opciones) => ejecutar('PUT', ruta, { ...opciones, cuerpo: cuerpo ?? {} }),
  patch: (ruta, cuerpo, opciones) => ejecutar('PATCH', ruta, { ...opciones, cuerpo: cuerpo ?? {} }),
  delete: (ruta, opciones) => ejecutar('DELETE', ruta, opciones),
  descargar: (ruta, consulta) => ejecutar('GET', ruta, { consulta, binario: true }),
};
