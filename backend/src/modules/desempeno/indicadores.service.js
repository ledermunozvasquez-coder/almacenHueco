/**
 * Servicio de Indicadores de Desempeño
 * Reglas de negocio RN-24.
 * Orquesta consultas de solo lectura para los indicadores del tablero.
 */

const {
  obtenerVentasComparativo,
  obtenerParetoProductos,
  obtenerVentasPorCategoria,
  obtenerComprasGanancias
} = require('./indicadores.repository');

/**
 * Consultar reporte comparativo de ventas (HU-104).
 * Solo Administrador (RN-24).
 */
async function obtenerVentasComparativoService(periodos, idVendedor, rol) {
  if (rol !== 'Administrador') {
    const error = new Error('Solo el Administrador puede consultar indicadores de desempeño');
    error.statusCode = 403;
    error.errorCode = 'ACCESS_DENIED';
    throw error;
  }

  const periodosArray = Array.isArray(periodos)
    ? periodos
    : periodos
      ? [periodos]
      : [];

  const resultado = await obtenerVentasComparativo(periodosArray, idVendedor);

  // Agrupar por periodo para facilitar consumo del frontend
  const porPeriodo = {};
  resultado.forEach((fila) => {
    const p = fila.periodo;
    if (!porPeriodo[p]) {
      porPeriodo[p] = { periodo: p, total: 0, cantidad: 0, vendedores: [] };
    }
    porPeriodo[p].total += parseFloat(fila.total_vendido || 0);
    porPeriodo[p].cantidad += parseInt(fila.cantidad_ventas || 0);
    if (fila.vendedor_nombre) {
      porPeriodo[p].vendedores.push({
        vendedor_id: fila.vendedor_id,
        vendedor_nombre: fila.vendedor_nombre,
        total: parseFloat(fila.total_vendido || 0),
        cantidad: parseInt(fila.cantidad_ventas || 0)
      });
    }
  });

  // Calcular variación porcentual entre periodos consecutivos
  const periodosOrdenados = Object.keys(porPeriodo).sort();
  for (let i = 1; i < periodosOrdenados.length; i++) {
    const anterior = porPeriodo[periodosOrdenados[i - 1]].total;
    const actual = porPeriodo[periodosOrdenados[i]].total;
    let variacion = 'N/A';
    if (anterior > 0) {
      variacion = parseFloat(((actual - anterior) / anterior * 100).toFixed(2));
    } else if (actual > 0) {
      variacion = 'N/A'; // división por cero
    }
    porPeriodo[periodosOrdenados[i]].variacion_porcentual = variacion;
  }
  if (periodosOrdenados.length > 0) {
    porPeriodo[periodosOrdenados[0]].variacion_porcentual = 'N/A';
  }

  return {
    periodos: periodosOrdenados.map((p) => porPeriodo[p]),
    resumen: {
      total_periodos: periodosOrdenados.length,
      total_ventas: Object.values(porPeriodo).reduce((s, p) => s + p.total, 0)
    }
  };
}

/**
 * Consultar productos destacados / pareto (HU-105).
 */
async function obtenerParetoProductosService(desde, hasta, idVendedor, formato, rol) {
  if (rol !== 'Administrador') {
    const error = new Error('Solo el Administrador puede consultar indicadores de desempeño');
    error.statusCode = 403;
    error.errorCode = 'ACCESS_DENIED';
    throw error;
  }

  const resultado = await obtenerParetoProductos(desde, hasta, idVendedor);

  if (formato === 'pdf') {
    // Pendiente TBD-02: mecanismo de generación/notificación de PDF
    return {
      productos: resultado.productos,
      totalGeneral: resultado.totalGeneral,
      nota: 'Exportación PDF pendiente (TBD-02)'
    };
  }

  return resultado;
}

/**
 * Consultar ventas por categoría (HU-106).
 */
async function obtenerVentasPorCategoriaService(desde, hasta, rol) {
  if (rol !== 'Administrador') {
    const error = new Error('Solo el Administrador puede consultar indicadores de desempeño');
    error.statusCode = 403;
    error.errorCode = 'ACCESS_DENIED';
    throw error;
  }

  return await obtenerVentasPorCategoria(desde, hasta);
}

/**
 * Consultar compras, ganancias y existencias (HU-107).
 */
async function obtenerComprasGananciasService(mes, rol) {
  if (rol !== 'Administrador') {
    const error = new Error('Solo el Administrador puede consultar indicadores de desempeño');
    error.statusCode = 403;
    error.errorCode = 'ACCESS_DENIED';
    throw error;
  }

  return await obtenerComprasGanancias(mes);
}

module.exports = {
  obtenerVentasComparativoService,
  obtenerParetoProductosService,
  obtenerVentasPorCategoriaService,
  obtenerComprasGananciasService
};