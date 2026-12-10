import { http } from './http.js';

/** Spec 006 — Proveedores. */
export const listarProveedores = (consulta) => http.get('/proveedores', consulta);
export const obtenerProveedor = (id) => http.get(`/proveedores/${id}`);
export const crearProveedor = (datos) => http.post('/proveedores', datos);
export const actualizarProveedor = (id, datos) => http.put(`/proveedores/${id}`, datos);
export const cambiarEstadoProveedor = (id, estado) => http.patch(`/proveedores/${id}/estado`, { estado });
export const eliminarProveedor = (id) => http.delete(`/proveedores/${id}`);
