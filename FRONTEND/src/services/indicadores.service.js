import { http } from './http.js';

/** Spec 012 — Panel de desempeño. */
export const ventasComparativo = (consulta) => http.get('/indicadores/ventas-comparativo', consulta);
export const paretoProductos = (consulta) => http.get('/indicadores/pareto-productos', consulta);
export const ventasPorCategoria = (consulta) => http.get('/indicadores/ventas-categoria', consulta);
export const comprasGanancias = (mes) => http.get('/indicadores/compras-ganancias', { mes });
