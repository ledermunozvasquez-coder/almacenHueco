import { http } from './http.js';

/** Spec 007 — Compras a proveedores. */
export const listarCompras = (consulta) => http.get('/compras', consulta);
export const obtenerCompra = (id) => http.get(`/compras/${id}`);
export const crearCompra = (datos) => http.post('/compras', datos);
export const anularCompra = (id, motivo) => http.patch(`/compras/${id}/anulacion`, { motivo });
export const descargarCompraPdf = (id) => http.descargar(`/compras/${id}/pdf`);
export const descargarReporteCompras = (mes) => http.descargar('/reportes/compras', { mes, formato: 'pdf' });
