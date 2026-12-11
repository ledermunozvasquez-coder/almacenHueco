/**
 * Configuración del frontend Fashion Core — Almacén El Hueco.
 *
 * El navegador no puede leer archivos .env: este módulo es su equivalente.
 * Copie los valores de `.env.example` aquí (o sirva una versión distinta de
 * este archivo por entorno). Nunca guarde secretos en este archivo: todo lo
 * que está aquí es público para cualquier visitante.
 */
const configuracionGlobal = globalThis.FASHION_CORE_CONFIG || {};

export const CONFIG = Object.freeze({
  /** URL base de la API REST (backend Express). Debe incluir /api/v1. */
  API_URL: configuracionGlobal.API_URL || 'http://localhost:3000/api/v1',
  /** Tiempo máximo de espera de cada petición, en milisegundos. */
  TIEMPO_ESPERA_MS: Number(configuracionGlobal.TIEMPO_ESPERA_MS) || 15000,
  /** Registros por página en los listados. */
  LIMITE_PAGINA: Number(configuracionGlobal.LIMITE_PAGINA) || 10,
  /** Clave de sessionStorage donde vive la sesión (token + usuario). */
  CLAVE_SESION: 'fashion-core.sesion',
  /** Ruta de la página de inicio de sesión, relativa a /src/pages/<modulo>/. */
  RUTA_LOGIN: '../acceso/login.html',
  /** Página a la que se envía cada rol después de iniciar sesión. */
  INICIO_POR_ROL: Object.freeze({
    Administrador: '../desempeno/desempeno.html',
    Vendedor: '../ventas/ventas.html',
    Cliente: '../catalogo/catalogo.html',
  }),
});
