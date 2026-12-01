/**
 * Consultas SQL parametrizadas y de solo lectura para los indicadores.
 */

const { pool } = require('../../config/db');

async function existeColumna(tabla, columna) {
  const [rows] = await pool.query(
    `SELECT 1
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND COLUMN_NAME = ?
     LIMIT 1`,
    [tabla, columna]
  );
  return rows.length > 0;
}

function errorFiltroVendedorNoDisponible() {
  const error = new Error(
    'El filtro por vendedor requiere la columna Ventas.id_vendedor, pendiente de migración.'
  );
  error.statusCode = 501;
  error.errorCode = 'INDICATOR_UNAVAILABLE';
  return error;
}

function mesSiguiente(mes) {
  const [anio, numeroMes] = mes.split('-').map(Number);
  const fecha = new Date(Date.UTC(anio, numeroMes, 1));
  return `${fecha.getUTCFullYear()}-${String(fecha.getUTCMonth() + 1).padStart(2, '0')}-01`;
}

function agregarFiltroFechas(where, params, alias, desde, hasta) {
  if (desde) {
    where.push(`${alias}.fecha_creacion >= ?`);
    params.push(`${desde} 00:00:00`);
  }
  if (hasta) {
    where.push(`${alias}.fecha_creacion < DATE_ADD(?, INTERVAL 1 DAY)`);
    params.push(`${hasta} 00:00:00`);
  }
}

/**
 * Ventas mensuales comparativas. `Ventas.id_vendedor` solo se consulta cuando
 * existe en la instalación; la columna está pendiente en CAMBIOS.md.
 */
async function obtenerVentasComparativo(periodos, idVendedor) {
  if (!periodos || periodos.length === 0) {
    return [];
  }

  const tieneVendedor = await existeColumna('Ventas', 'id_vendedor');
  if (idVendedor && !tieneVendedor) {
    throw errorFiltroVendedorNoDisponible();
  }

  const condiciones = [];
  const params = [];
  periodos.forEach((periodo) => {
    const inicio = `${periodo}-01`;
    condiciones.push(
      '(v.fecha_creacion >= ? AND v.fecha_creacion < ?)'
    );
    params.push(inicio, mesSiguiente(periodo));
  });

  const filtroVendedor = idVendedor ? 'AND v.id_vendedor = ?' : '';
  if (idVendedor) params.push(idVendedor);

  const columnasVendedor = tieneVendedor
    ? `v.id_vendedor AS vendedor_id,
       CONCAT_WS(' ', u.primer_nombre, u.primer_apellido) AS vendedor_nombre,`
    : '';
  const joinVendedor = tieneVendedor
    ? 'LEFT JOIN Usuario u ON v.id_vendedor = u.id'
    : '';
  const agrupacionVendedor = tieneVendedor ? ', v.id_vendedor' : '';

  const [rows] = await pool.query(
    `SELECT
       ${columnasVendedor}
       DATE_FORMAT(v.fecha_creacion, '%Y-%m') AS periodo,
       COUNT(*) AS cantidad_ventas,
       SUM(v.valor_total) AS total_vendido
     FROM Ventas v
     ${joinVendedor}
     WHERE UPPER(v.estado) = 'CONFIRMADA'
       AND (${condiciones.join(' OR ')})
       ${filtroVendedor}
     GROUP BY periodo${agrupacionVendedor}
     ORDER BY periodo, total_vendido DESC`,
    params
  );

  return rows;
}

/**
 * Pareto por valor vendido. El saldo histórico promedio no se puede deducir
 * con fiabilidad del esquema actual, por eso la rotación se devuelve como null.
 */
async function obtenerParetoProductos(desde, hasta, idVendedor) {
  const tieneVendedor = idVendedor
    ? await existeColumna('Ventas', 'id_vendedor')
    : false;
  if (idVendedor && !tieneVendedor) {
    throw errorFiltroVendedorNoDisponible();
  }

  const condiciones = ["UPPER(v.estado) = 'CONFIRMADA'"];
  const params = [];
  agregarFiltroFechas(condiciones, params, 'v', desde, hasta);
  if (idVendedor) {
    condiciones.push('v.id_vendedor = ?');
    params.push(idVendedor);
  }

  const [rows] = await pool.query(
    `SELECT
       p.id AS producto_id,
       p.nombre AS producto_nombre,
       p.Categoria_id,
       cat.nombre AS categoria_nombre,
       SUM(dv.cantidad) AS unidades_vendidas,
       SUM(dv.precio_total) AS valor_vendido,
       i.cantidad AS existencia_actual,
       NULL AS rotacion
     FROM Detalle_Venta dv
     JOIN Ventas v ON dv.Ventas_id = v.id
     JOIN Producto p ON dv.Producto_id = p.id
     LEFT JOIN Categoria cat ON p.Categoria_id = cat.id
     LEFT JOIN Inventario i ON p.id = i.Producto_id
     WHERE ${condiciones.join(' AND ')}
     GROUP BY
       p.id, p.nombre, p.Categoria_id, cat.nombre, i.cantidad
     ORDER BY valor_vendido DESC, p.id ASC`,
    params
  );

  const productos = rows.map((row) => ({
    ...row,
    unidades_vendidas: Number(row.unidades_vendidas || 0),
    valor_vendido: Number(row.valor_vendido || 0),
    existencia_actual: row.existencia_actual === null
      ? null
      : Number(row.existencia_actual),
    rotacion: null,
  }));
  const totalGeneral = productos.reduce(
    (total, producto) => total + producto.valor_vendido,
    0
  );
  const umbralPareto = totalGeneral * 0.8;
  let totalAcumulado = 0;
  let dentroDelPareto = totalGeneral > 0;

  productos.forEach((producto) => {
    const acumuladoAnterior = totalAcumulado;
    totalAcumulado += producto.valor_vendido;
    producto.en_pareto = dentroDelPareto && acumuladoAnterior < umbralPareto;
    producto.acumulado = Number(totalAcumulado.toFixed(2));
    if (totalAcumulado >= umbralPareto) {
      dentroDelPareto = false;
    }
  });

  return { totalGeneral, productos };
}

/**
 * Ventas confirmadas/no anuladas por categoría dentro del rango inclusivo.
 */
async function obtenerVentasPorCategoria(desde, hasta) {
  const condiciones = ["UPPER(v.estado) = 'CONFIRMADA'"];
  const params = [];
  agregarFiltroFechas(condiciones, params, 'v', desde, hasta);

  const [rows] = await pool.query(
    `SELECT
       cat.id AS categoria_id,
       cat.nombre AS categoria_nombre,
       SUM(dv.cantidad) AS unidades_vendidas,
       SUM(dv.precio_total) AS valor_total
     FROM Detalle_Venta dv
     JOIN Ventas v ON dv.Ventas_id = v.id
     JOIN Producto p ON dv.Producto_id = p.id
     JOIN Categoria cat ON p.Categoria_id = cat.id
     WHERE ${condiciones.join(' AND ')}
     GROUP BY cat.id, cat.nombre
     ORDER BY valor_total DESC, cat.id ASC`,
    params
  );

  return rows;
}

function obtenerPeriodosCuatroMeses(mes) {
  const [anio, numeroMes] = mes.split('-').map(Number);
  return [-3, -2, -1, 0].map((desplazamiento) => {
    const fecha = new Date(Date.UTC(anio, numeroMes - 1 + desplazamiento, 1));
    return `${fecha.getUTCFullYear()}-${String(fecha.getUTCMonth() + 1).padStart(2, '0')}`;
  });
}

/**
 * Compras, ganancia bruta y existencias del mes. El coste vendido usa
 * Producto.precio_compra, único coste disponible en el SQL original.
 */
async function obtenerComprasGanancias(mes) {
  const periodos = obtenerPeriodosCuatroMeses(mes);
  const desdeComparativa = `${periodos[0]}-01`;
  const hastaComparativa = mesSiguiente(mes);
  const desdeMes = `${mes}-01`;
  const hastaMes = mesSiguiente(mes);

  const [ventasPorMes] = await pool.query(
    `SELECT
       DATE_FORMAT(v.fecha_creacion, '%Y-%m') AS mes,
       SUM(v.valor_total) AS total_mes
     FROM Ventas v
     WHERE UPPER(v.estado) = 'CONFIRMADA'
       AND v.fecha_creacion >= ?
       AND v.fecha_creacion < ?
     GROUP BY mes
     ORDER BY mes`,
    [desdeComparativa, hastaComparativa]
  );

  const [costosPorMes] = await pool.query(
    `SELECT
       DATE_FORMAT(v.fecha_creacion, '%Y-%m') AS mes,
       SUM(dv.cantidad * p.precio_compra) AS costo_vendido_mes
     FROM Detalle_Venta dv
     JOIN Ventas v ON dv.Ventas_id = v.id
     JOIN Producto p ON dv.Producto_id = p.id
     WHERE UPPER(v.estado) = 'CONFIRMADA'
       AND v.fecha_creacion >= ?
       AND v.fecha_creacion < ?
     GROUP BY mes
     ORDER BY mes`,
    [desdeComparativa, hastaComparativa]
  );

  const [compras] = await pool.query(
    `SELECT
       COALESCE(SUM(c.valor_total), 0) AS total_compras,
       COUNT(*) AS cantidad_compras
     FROM Compras c
     WHERE c.fecha_creacion >= ?
       AND c.fecha_creacion < ?`,
    [desdeMes, hastaMes]
  );

  const tieneStockReservado = await existeColumna('Producto', 'stock_reservado');
  const existenciaDisponible = tieneStockReservado
    ? 'i.cantidad - COALESCE(p.stock_reservado, 0)'
    : 'i.cantidad';

  const [categoriasExistencia] = await pool.query(
    `SELECT
       cat.id AS categoria_id,
       cat.nombre AS categoria_nombre,
       SUM(${existenciaDisponible}) AS unidades_existencia
     FROM Inventario i
     JOIN Producto p ON i.Producto_id = p.id
     JOIN Categoria cat ON p.Categoria_id = cat.id
     WHERE p.estado = 1
     GROUP BY cat.id, cat.nombre
     ORDER BY unidades_existencia DESC, cat.id ASC`
  );

  const ventasMap = new Map(
    ventasPorMes.map((fila) => [fila.mes, Number(fila.total_mes || 0)])
  );
  const costosMap = new Map(
    costosPorMes.map((fila) => [
      fila.mes,
      Number(fila.costo_vendido_mes || 0),
    ])
  );
  const comparativa = periodos.slice(0, 3).map((periodo) => {
    const totalMes = ventasMap.get(periodo) || 0;
    const costoVendido = costosMap.get(periodo) || 0;
    return {
      mes: periodo,
      total_mes: totalMes,
      costo_vendido_mes: costoVendido,
      ganancia_bruta_mes: totalMes - costoVendido,
    };
  });

  const totalVentasMes = ventasMap.get(mes) || 0;
  const costoTotal = costosMap.get(mes) || 0;

  return {
    mes,
    ventas_mes: totalVentasMes,
    compras_mes: Number(compras[0]?.total_compras || 0),
    costo_vendido_mes: costoTotal,
    ganancia_bruta_mes: totalVentasMes - costoTotal,
    comparativa_3_meses: comparativa,
    categorias_por_existencia: categoriasExistencia.map((fila) => ({
      ...fila,
      unidades_existencia: Number(fila.unidades_existencia || 0),
    })),
  };
}

module.exports = {
  obtenerVentasComparativo,
  obtenerParetoProductos,
  obtenerVentasPorCategoria,
  obtenerComprasGanancias,
};
