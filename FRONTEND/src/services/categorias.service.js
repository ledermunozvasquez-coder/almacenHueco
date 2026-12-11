import { http } from './http.js';

/** Spec 004 — Categorías (jerarquía e historial de cambios). */
export const listarCategorias = (consulta) => http.get('/categorias', consulta);
export const obtenerCategoria = (id) => http.get(`/categorias/${id}`);
export const crearCategoria = (datos) => http.post('/categorias', datos);
export const actualizarCategoria = (id, datos) => http.put(`/categorias/${id}`, datos);
export const cambiarEstadoCategoria = (id, estado) => http.patch(`/categorias/${id}/estado`, { estado });
export const eliminarCategoria = (id) => http.delete(`/categorias/${id}`);
export const historialCategoria = (id) => http.get(`/categorias/${id}/historial`);
export const restaurarCategoria = (id, idHistorial) => http.post(`/categorias/${id}/historial/${idHistorial}/restauracion`);
