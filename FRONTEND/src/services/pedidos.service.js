import { http } from './http.js';

/** Spec 009 — Pedidos (bodega y portal del cliente). */
export const listarPedidos = (consulta) => http.get('/pedidos', consulta);
export const listarMisPedidos = (consulta) => http.get('/clientes/me/pedidos', consulta);
export const obtenerPedido = (id) => http.get(`/pedidos/${id}`);
export const crearPedido = (datos) => http.post('/pedidos', datos);
export const crearMiPedido = (datos) => http.post('/clientes/me/pedidos', datos);
export const cambiarEstadoPedido = (id, estado) => http.patch(`/pedidos/${id}/estado`, { estado });
export const anularPedido = (id, motivo) => http.patch(`/pedidos/${id}/anulacion`, { motivo, confirmar: true });
export const registrarEnvioPedido = (id, datos) => http.patch(`/pedidos/${id}/envio`, datos);
export const pedidosPorVencer = (horas) => http.get('/pedidos/por-vencer', { horas });
export const descargarPedidoPdf = (id) => http.descargar(`/pedidos/${id}/pdf`);
export const agregarProductoPedido = (id, datos) => http.post(`/pedidos/${id}/productos`, datos);
export const quitarProductoPedido = (id, idProducto) => http.delete(`/pedidos/${id}/productos/${idProducto}`);
/** formato: 'pdf' | 'excel' */
export const descargarInformePedidos = (consulta) => http.descargar('/reportes/pedidos', consulta);
