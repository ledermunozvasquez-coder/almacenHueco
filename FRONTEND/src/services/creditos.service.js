import { http } from './http.js';

/** Spec 010 — Créditos y abonos. */
export const listarCreditos = (consulta) => http.get('/creditos', consulta);
export const listarMisCreditos = (consulta) => http.get('/clientes/me/creditos', consulta);
export const obtenerCredito = (id) => http.get(`/creditos/${id}`);
export const crearCredito = (datos) => http.post('/creditos', datos);
export const cambiarEstadoCredito = (id, estado) => http.patch(`/creditos/${id}/estado`, { estado });
export const anularCredito = (id, motivo) => http.patch(`/creditos/${id}/anulacion`, { motivo, confirmar: true });
export const creditosPorVencer = (dias) => http.get('/creditos/por-vencer', { dias });
export const enviarRecordatorio = (id) => http.post(`/creditos/${id}/recordatorio`);
export const listarAbonos = (consulta) => http.get('/abonos', consulta);
export const listarMisAbonos = (consulta) => http.get('/clientes/me/abonos', consulta);
export const registrarAbono = (idPedido, datos) => http.post(`/pedidos/${idPedido}/abonos`, datos);
export const registrarMiAbono = (idPedido, datos) => http.post(`/clientes/me/pedidos/${idPedido}/abonos`, datos);
export const verificarAbono = (id, accion, motivo) => http.patch(`/abonos/${id}/verificacion`, { accion, motivo });
export const anularAbono = (id, motivo) => http.patch(`/abonos/${id}/anulacion`, { motivo, confirmar: true });
export const descargarAbonoPdf = (id) => http.descargar(`/abonos/${id}/pdf`);
export const obtenerAbono = (id) => http.get(`/abonos/${id}`);
