import { http } from './http.js';

/** Spec 011 — Ventas. */
export const listarVentas = (consulta) => http.get('/ventas', consulta);
export const obtenerVenta = (id) => http.get(`/ventas/${id}`);
export const crearVenta = (datos) => http.post('/ventas', datos);
export const agregarProductoVenta = (id, datos) => http.post(`/ventas/${id}/productos`, datos);
export const quitarProductoVenta = (id, idProducto) => http.delete(`/ventas/${id}/productos/${idProducto}`);
export const confirmarVenta = (id) => http.patch(`/ventas/${id}/confirmacion`);
export const anularVenta = (id, motivo) => http.patch(`/ventas/${id}/anulacion`, { motivo, confirmar: true });
export const venderPedido = (idPedido) => http.post(`/pedidos/${idPedido}/venta`);
export const descargarComprobante = (id) => http.descargar(`/ventas/${id}/comprobante.pdf`);
/** Columnas que la API permite exportar a Excel (el parámetro campos es obligatorio para xlsx). */
const COLUMNAS_EXCEL = 'codigo,cliente,documento_cliente,fecha,total,pago,saldo_pendiente,tipo_transaccion,metodo_pago,estado';
/** formato: 'pdf' | 'xlsx' */
export const descargarReporteVentas = ({ desde, hasta, formato }) => http.descargar('/reportes/ventas', {
  desde, hasta, formato, campos: formato === 'xlsx' ? COLUMNAS_EXCEL : undefined,
});
