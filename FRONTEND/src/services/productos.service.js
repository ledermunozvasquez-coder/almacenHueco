import { http } from './http.js';

/** Spec 005 — Productos, inventario y catálogo público. */
export const listarProductos = (consulta) => http.get('/productos', consulta);
export const obtenerProducto = (id) => http.get(`/productos/${id}`);
export const crearProducto = (datos) => http.post('/productos', datos);
export const actualizarProducto = (id, datos) => http.put(`/productos/${id}`, datos);
export const cambiarEstadoProducto = (id, estado, motivo) => http.patch(`/productos/${id}/estado`, { estado, motivo });
export const eliminarProducto = (id) => http.delete(`/productos/${id}`);
export const agregarImagenes = (id, imagenes) => http.post(`/productos/${id}/imagenes`, { imagenes });
export const ajustarExistencias = (id, datos) => http.post(`/productos/${id}/ajustes`, datos);
export const movimientosProducto = (id, consulta) => http.get(`/productos/${id}/movimientos`, consulta);
export const existenciasBajas = () => http.get('/productos/existencias-bajas');
export const productosSinVentas = (meses) => http.get('/productos/sin-ventas', { meses });
export const consultarCatalogo = (consulta) => http.get('/catalogo', consulta, { publica: true });
export const comportamientoProducto = (id, consulta) => http.get(`/productos/${id}/comportamiento`, consulta);
