/**
 * Repositorio de Indicadores de Desempeño
 * Contiene solo consultas SQL parametrizadas con mysql2/promise.
 * Todos los endpoints son de solo lectura (SELECT).
 */

const { pool } = require('../../config/db');

/**
 * Obtener ventas comparativas por periodo y opcionalmente por vendedor.
 * periodos: array de strings "YYYY-MM" o "YYYY-WW" (semana).
 */
async function obtenerVentasComparativo(periodos, idVendedor) {
  if (!periodos || periodos.length === 0) {
    return [];
  }

  // Construir condiciones para cada periodo (formato YYYY-MM)
  const condiciones = [];
  const params = [];

  periodos.forEach((periodo, idx) => {
    const [anio, mes] = periodo.split('-').map(Number);
    const inicio = new Date(anio, mes - 1, 1);
    const fin = new Date(anio, mes, 0); // último día del mes

    condiciones.push(`(v.fecha_creacion >= ? AND v.fecha_creacion <= ?`);
    params.push(inicio.toISOString().slice(0, 19).replace('T', ' '));
    params.push(fin.toISOString().slice(0, 19).replace('T', ' '));

    if (idVendedor) {
      condiciones[condiciones.length - 1] += ` AND v.id_vendedor = ?`;
      params.push(idVendedor);
    }

    condiciones[condiciones.length - 1] += `)`;
  });

  const where = condiciones.join(' OR ');

  const [rows] = await pool.query(
    `SELECT
       v.id_vendedor AS vendedor_id,
       u.primer_nombre AS vendedor_nombre,
       DATE_FORMAT(v.fecha_creacion, '%Y-%m') AS periodo,
       COUNT(*) AS cantidad_ventas,
       SUM(v.valor_total) AS total_vendido
     FROM Ventas v
     LEFT JOIN Usuario u ON v.id_vendedor = u.id
     WHERE v.estado = 'confirmada'
       AND (${where})
     GROUP BY v.id_vendedor, periodo
     ORDER BY periodo, total_vendido DESC`,
    params
  );

  return rows;
}

/**
 * Obtener productos destacados (pareto) con rotación.
 * Retorna productos ordenados por ventas descendente con acumulación hasta 80%.
 */
async function obtenerParetoProductos(desde, hasta, idVendedor) {
  let where = 'WHERE v.estado = \'confirmada\'';
  const params = [];

  if (desde) {
    where += ' AND v.fecha_creacion >= ?';
    params.push(desde);
  }
  if (hasta) {
    where += ' AND v.fecha_creacion <= ?';
    params.push(hasta);
  }
  if (idVendedor) {
    where += ' AND v.id_vendedor = ?';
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
       CASE WHEN i.cantidad > 0
         THEN ROUND(SUM(dv.cantidad) / i.cantidad, 2)
         ELSE NULL
       END AS rotacion
     FROM Detalle_Venta dv
     JOIN Ventas v ON dv.Ventas_id = v.id
     JOIN Producto p ON dv.Producto_id = p.id
     LEFT JOIN Categoria cat ON p.Categoria_id = cat.id
     LEFT JOIN Inventario i ON p.id = i.Producto_id
     ${where}
     GROUP BY p.id, p.nombre, p.Categoria_id, cat.nombre, i.cantidad
     ORDER BY valor_vendido DESC`,
    params
  );

  // Calcular pareto acumulado (80%)
  let totalAcumulado = 0;
  const totalGeneral = rows.reduce((sum, r) => sum + parseFloat(r.valor_vendido || 0), 0);
  const umbralPareto = totalGeneral * 0.8;

  const resultado = rows.map((r, idx) => {
    totalAcumulado += parseFloat(r.valor_vendido || 0);
    return {
      ...r,
      en_pareto: totalAcumulado <= umbralPareto || idx === 0,
      acumulado: parseFloat(totalAcumulado.toFixed(2))
    };
  });

  return { totalGeneral, productos: resultado };
}

/**
 * Obtener ventas agrupadas por categoría con unidades y valor.
 */
async function obtenerVentasPorCategoria(desde, hasta) {
  let where = 'WHERE v.estado = \'confirmada\'';
  const params = [];

  if (desde) {
    where += ' AND v.fecha_creacion >= ?';
    params.push(desde);
  }
  if (hasta) {
    where += ' AND v.fecha_creacion <= ?';
    params.push(hasta);
  }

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
     ${where}
     GROUP BY cat.id, cat.nombre
     ORDER BY valor_total DESC`,
    params
  );

  return rows;
}

/**
 * Obtener compras, ganancias y existencias por periodo.
 * mes: formato YYYY-MM.
 */
async function obtenerComprasGanancias(mes) {
  let whereVentas = "WHERE v.estado = 'confirmada'";
  let whereCompras = 'WHERE 1=1';
  const paramsVentas = [];
  const paramsCompras = [];

  if (mes) {
    const [anio, m] = mes.split('-').map(Number);
    const inicioMes = new Date(anio, m - 1, 1);
    const finMes = new Date(anio, m, 0);

    whereVentas += ` AND v.fecha_creacion >= ? AND v.fecha_creacion <= ?`;
    paramsVentas.push(
      inicioMes.toISOString().slice(0, 19).replace('T', ' '),
      finMes.toISOString().slice(0, 19).replace('T', ' ')
    );

    whereCompras += ` AND c.fecha_creacion >= ? AND c.fecha_creacion <= ?`;
    paramsCompras.push(
      inicioMes.toISOString().slice(0, 19).replace('T', ' '),
      finMes.toISOString().slice(0, 19).replace('T', ' ')
    );
  }

  // Ventas del mes actual (confirmadas)
  const [ventasMes] = await pool.query(
    `SELECT SUM(valor_total) AS total_ventas, COUNT(*) AS cantidad_ventas
     FROM Ventas v
     ${whereVentas}`,
    paramsVentas
  );

  // Compras del mes
  const [comprasMes] = await pool.query(
    `SELECT SUM(valor_total) AS total_compras, COUNT(*) AS cantidad_compras
     FROM Compras c
     ${whereCompras}`,
    paramsCompras
  );

  // Ventas de los 3 meses anteriores para comparación
  const fechaReferencia = mes
    ? new Date(`${mes}-01`)
    : new Date();
  fechaReferencia.setMonth(fechaReferencia.getMonth() - 3);
  const desde3Meses = fechaReferencia.toISOString().slice(0, 19).replace('T', ' ');

  const [ventas3Meses] = await pool.query(
    `SELECT
       DATE_FORMAT(v.fecha_creacion, '%Y-%m') AS mes,
       SUM(v.valor_total) AS total_mes
     FROM Ventas v
     WHERE v.estado = 'confirmada'
       AND v.fecha_creacion >= ?
     GROUP BY mes
     ORDER BY mes ASC`,
    [desde3Meses]
  );

  // Ganancia bruta: ventas del mes − costo de lo vendido (usando precio_compra * cantidad)
  const totalVentasMes = parseFloat(ventasMes[0]?.total_ventas || 0);
  const totalComprasMes = parseFloat(comprasMes[0]?.total_compras || 0);

  // Costo de lo vendido del mes (precio_compra de productos vendidos)
  let whereCosto = 'WHERE v.estado = \'confirmada\'';
  const paramsCosto = [];
  if (mes) {
    const [anio, m] = mes.split('-').map(Number);
    const inicioMes = new Date(anio, m - 1, 1);
    const finMes = new Date(anio, m, 0);
    whereCosto += ` AND v.fecha_creacion >= ? AND v.fecha_creacion <= ?`;
    paramsCosto.push(
      inicioMes.toISOString().slice(0, 19).replace('T', ' '),
      finMes.toISOString().slice(0, 19).replace('T', ' ')
    );
  }

  const [costoVendido] = await pool.query(
    `SELECT SUM(dv.cantidad * p.precio_compra) AS costo_total
     FROM Detalle_Venta dv
     JOIN Ventas v ON dv.Ventas_id = v.id
     JOIN Producto p ON dv.Producto_id = p.id
     ${whereCosto}`,
    paramsCosto
  );

  const costoTotal = parseFloat(costoVendido[0]?.costo_total || 0);
  const gananciaBruta = totalVentasMes - costoTotal;

  // Categorías con más existencias
  const [categoriasExistencia] = await pool.query(
    `SELECT
       cat.id AS categoria_id,
       cat.nombre AS categoria_nombre,
       SUM(i.cantidad) AS unidades_existencia
     FROM Inventario i
     JOIN Producto p ON i.Producto_id = p.id
     JOIN Categoria cat ON p.Categoria_id = cat.id
     WHERE p.estado = 1
     GROUP BY cat.id, cat.nombre
     ORDER BY unidades_existencia DESC`
  );

  return {
    mes,
    ventas_mes: totalVentasMes,
    compras_mes: totalComprasMes,
    costo_vendido_mes: costoTotal,
    ganancia_bruta_mes: gananciaBruta,
    comparativa_3_meses: ventas3Meses,
    categorias_por_existencia: categoriasExistencia
  };
}

module.exports = {
  obtenerVentasComparativo,
  obtenerParetoProductos,
  obtenerVentasPorCategoria,
  obtenerComprasGanancias
};