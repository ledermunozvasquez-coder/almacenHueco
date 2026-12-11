import { http } from './http.js';

/** Spec 013 — Integración externa de envío (geocodificación y distancia). */
export const geocodificar = (direccion) => http.get('/envio/geocodificar', { direccion });
export const cotizarEnvio = (origen, destino) => http.get('/envio/cotizar', { origen, destino });
export const listarCotizaciones = (consulta) => http.get('/envio/cotizaciones', consulta);
export const registrarCotizacionPedido = (idPedido, datos) => http.post(`/pedidos/${idPedido}/cotizacion`, datos);
