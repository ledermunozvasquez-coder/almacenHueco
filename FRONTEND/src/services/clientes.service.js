import { http } from './http.js';

/** Spec 008 — Clientes. */
export const listarClientes = (consulta) => http.get('/clientes', consulta);
export const obtenerCliente = (id) => http.get(`/clientes/${id}`);
export const crearCliente = (datos) => http.post('/clientes', datos);
export const actualizarCliente = (id, datos) => http.put(`/clientes/${id}`, datos);
export const cambiarEstadoCliente = (id, estado, confirmar = false) =>
  http.patch(`/clientes/${id}/estado`, { estado, confirmar_pedidos_pendientes: confirmar });
export const eliminarCliente = (id) => http.delete(`/clientes/${id}`);
