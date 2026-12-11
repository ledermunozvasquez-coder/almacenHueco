import { CONFIG } from '../config.js';

/**
 * Sesión del usuario en sessionStorage (se borra al cerrar la pestaña).
 * El token JWT solo se lee aquí y en http.js: nunca se escribe en el DOM
 * ni en la consola.
 */
function leer() {
  try {
    const texto = sessionStorage.getItem(CONFIG.CLAVE_SESION);
    return texto ? JSON.parse(texto) : null;
  } catch {
    return null;
  }
}

export function guardarSesion({ token, usuario }) {
  sessionStorage.setItem(CONFIG.CLAVE_SESION, JSON.stringify({ token, usuario }));
}

export function obtenerToken() {
  return leer()?.token || null;
}

export function obtenerUsuario() {
  return leer()?.usuario || null;
}

export function haySesion() {
  return Boolean(obtenerToken());
}

export function limpiarSesion() {
  sessionStorage.removeItem(CONFIG.CLAVE_SESION);
}

export function tieneRol(roles = []) {
  const usuario = obtenerUsuario();
  if (!usuario) return false;
  if (roles.length === 0) return true;
  return roles.includes(usuario.rol);
}
