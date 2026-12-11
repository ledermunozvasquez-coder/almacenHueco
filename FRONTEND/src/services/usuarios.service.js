import { http } from './http.js';

/** Spec 002 — Gestión de usuarios y perfil propio. */
export const listarUsuarios = (consulta) => http.get('/usuarios', consulta);
export const obtenerUsuario = (id) => http.get(`/usuarios/${id}`);
export const crearUsuario = (datos) => http.post('/usuarios', datos);
export const actualizarUsuario = (id, datos) => http.put(`/usuarios/${id}`, datos);
export const cambiarEstadoUsuario = (id, estado) => http.patch(`/usuarios/${id}/estado`, { estado });
export const eliminarUsuario = (id) => http.delete(`/usuarios/${id}`);
export const obtenerPerfil = () => http.get('/usuarios/me');
export const actualizarPerfil = (datos) => http.put('/usuarios/me', datos);
/** formato: 'pdf' | 'excel' */
export const descargarReporteUsuarios = (consulta, formato = 'pdf') => http.descargar('/reportes/usuarios', { ...consulta, formato });
