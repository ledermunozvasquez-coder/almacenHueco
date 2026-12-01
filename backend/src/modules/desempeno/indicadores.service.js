/**
 * Servicio de Indicadores de Desempeño.
 * Orquesta consultas de solo lectura y aplica RN-24.
 */

const {
  obtenerVentasComparativo,
  obtenerParetoProductos,
  obtenerVentasPorCategoria,
  obtenerComprasGanancias,
} = require('./indicadores.repository');
const {
  esFechaCalendario,
  esMesCalendario,
} = require('./indicadores.validator');

function exigirAdministrador(rol) {
  if (rol !== 'Administrador') {
    const error = new Error(
      'Solo el Administrador puede consultar indicadores de desempeño'
    );
    error.statusCode = 403;
    error.errorCode = 'ACCESS_DENIED';
    throw error;
  }
}

function errorValidacion(message) {
  const error = new Error(message);
  error.statusCode = 422;
  error.errorCode = 'VALIDATION_ERROR';
  return error;
}

function validarIdVendedor(idVendedor) {
  if (idVendedor !== null && idVendedor !== undefined
    && (!Number.isInteger(Number(idVendedor)) || Number(idVendedor) <= 0)) {
    throw errorValidacion('ID de vendedor inválido');
  }
}

function validarFechas(desde, hasta) {
  if (desde !== undefined && !esFechaCalendario(desde)) {
    throw errorValidacion('La fecha desde debe usar el formato YYYY-MM-DD');
  }
  if (hasta !== undefined && !esFechaCalendario(hasta)) {
    throw errorValidacion('La fecha hasta debe usar el formato YYYY-MM-DD');
  }
  if (desde && hasta && hasta < desde) {
    throw errorValidacion('La fecha hasta no puede ser anterior a desde');
  }
}

/**
 * Consultar ventas comparativas por mes. Solo Administrador (RN-24).
 */
async function obtenerVentasComparativoService(periodos, idVendedor, rol) {
  exigirAdministrador(rol);
  validarIdVendedor(idVendedor);

  const periodosArray = Array.isArray(periodos) ? periodos : [periodos];
  if (periodosArray.length < 2
    || !periodosArray.every(esMesCalendario)
    || new Set(periodosArray).size !== periodosArray.length) {
    throw errorValidacion(
      'Debe indicar al menos dos meses válidos y no repetidos en formato YYYY-MM'
    );
  }

  const periodosOrdenados = [...periodosArray].sort();
  const resultado = await obtenerVentasComparativo(periodosOrdenados, idVendedor);
  const porPeriodo = {};

  periodosOrdenados.forEach((periodo) => {
    porPeriodo[periodo] = {
      periodo,
      total: 0,
      cantidad: 0,
      vendedores: [],
    };
  });

  resultado.forEach((fila) => {
    const periodo = porPeriodo[fila.periodo];
    if (!periodo) {
      return;
    }

    const total = Number(fila.total_vendido || 0);
    const cantidad = Number(fila.cantidad_ventas || 0);
    periodo.total += total;
    periodo.cantidad += cantidad;
    if (fila.vendedor_id !== undefined && fila.vendedor_id !== null) {
      periodo.vendedores.push({
        vendedor_id: fila.vendedor_id,
        vendedor_nombre: fila.vendedor_nombre,
        total,
        cantidad,
      });
    }
  });

  for (let i = 0; i < periodosOrdenados.length; i += 1) {
    const actual = porPeriodo[periodosOrdenados[i]];
    if (i === 0) {
      actual.variacion_porcentual = 'N/A';
      continue;
    }

    const anterior = porPeriodo[periodosOrdenados[i - 1]].total;
    actual.variacion_porcentual = anterior > 0
      ? Number((((actual.total - anterior) / anterior) * 100).toFixed(2))
      : 'N/A';
  }

  return {
    periodos: periodosOrdenados.map((periodo) => porPeriodo[periodo]),
    resumen: {
      total_periodos: periodosOrdenados.length,
      total_ventas: Object.values(porPeriodo)
        .reduce((suma, periodo) => suma + periodo.total, 0),
    },
  };
}

/**
 * Consultar productos destacados / pareto (HU-105).
 */
async function obtenerParetoProductosService(
  desde, hasta, idVendedor, formato, rol
) {
  exigirAdministrador(rol);
  validarFechas(desde, hasta);
  validarIdVendedor(idVendedor);
  if (formato !== undefined && formato !== null
    && !['pdf', 'json'].includes(formato)) {
    throw errorValidacion('Formato inválido');
  }

  if (formato === 'pdf') {
    const error = new Error(
      'La exportación PDF está pendiente de definición (TBD-02).'
    );
    error.statusCode = 501;
    error.errorCode = 'FEATURE_UNAVAILABLE';
    throw error;
  }

  return obtenerParetoProductos(desde, hasta, idVendedor);
}

/**
 * Consultar ventas por categoría (HU-106).
 */
async function obtenerVentasPorCategoriaService(desde, hasta, rol) {
  exigirAdministrador(rol);
  validarFechas(desde, hasta);
  return obtenerVentasPorCategoria(desde, hasta);
}

/**
 * Consultar compras, ganancias y existencias (HU-107).
 */
async function obtenerComprasGananciasService(mes, rol) {
  exigirAdministrador(rol);
  if (!esMesCalendario(mes)) {
    throw errorValidacion('Mes inválido, usar formato YYYY-MM');
  }
  return obtenerComprasGanancias(mes);
}

module.exports = {
  obtenerVentasComparativoService,
  obtenerParetoProductosService,
  obtenerVentasPorCategoriaService,
  obtenerComprasGananciasService,
};
