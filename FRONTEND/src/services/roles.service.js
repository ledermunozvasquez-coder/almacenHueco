import { http } from './http.js';

/** Spec 001 — Roles y permisos. */
export const listarRoles = (consulta) => http.get('/roles', consulta);
export const obtenerRol = (id) => http.get(`/roles/${id}`);
export const crearRol = (datos) => http.post('/roles', datos);
export const actualizarRol = (id, datos) => http.put(`/roles/${id}`, datos);
export const eliminarRol = (id) => http.delete(`/roles/${id}`);
export const cambiarEstadoRol = (id, estado) => http.patch(`/roles/${id}/estado`, { estado });
export const listarPermisos = () => http.get('/permisos', { limit: 100 });
export const permisosDeRol = (id, consulta = { limit: 100 }) => http.get(`/roles/${id}/permisos`, consulta);
export const asignarPermisos = (id, permisos) => http.post(`/roles/${id}/permisos`, { permisos });
export const quitarPermiso = (id, idPermiso) => http.delete(`/roles/${id}/permisos/${idPermiso}`);
