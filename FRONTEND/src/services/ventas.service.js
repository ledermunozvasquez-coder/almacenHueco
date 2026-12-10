import { http } from './http.js';

/** Spec 011 — Ventas. */
export const listarVentas = (consulta) => http.get('/ventas', consulta);
export const obtenerVenta = (id) => http.get(`/ventas/${id}`);
export const crearVenta = (datos) => http.post('/ventas', datos);
export const confirmarVenta = (id) => http.patch(`/ventas/${id}/confirmacion`);
export const anularVenta = (id, motivo) => http.patch(`/ventas/${id}/anulacion`, { motivo, confirmar: 'true' });
export const venderPedido = (idPedido) => http.post(`/pedidos/${idPedido}/venta`);
export const descargarComprobante = (id) => http.descargar(`/ventas/${id}/comprobante.pdf`);
