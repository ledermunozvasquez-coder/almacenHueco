import { http } from './http.js';
import { guardarSesion, limpiarSesion } from './sesion.service.js';

/** Spec 003 — Gestión de acceso (login, logout, recuperación y registro). */
export async function iniciarSesion(correo, contrasena) {
  const { data } = await http.post('/auth/login', { correo, contrasena }, { publica: true });
  guardarSesion({ token: data.token, usuario: data.usuario });
  return data.usuario;
}

export async function cerrarSesion() {
  try {
    await http.post('/auth/logout');
  } finally {
    limpiarSesion();
  }
}

export const recuperarContrasena = (correo) => http.post('/auth/recuperar', { correo }, { publica: true });
export const restablecerContrasena = (datos) => http.post('/auth/restablecer', datos, { publica: true });
export const registrarCliente = (datos) => http.post('/auth/registro', datos, { publica: true });
