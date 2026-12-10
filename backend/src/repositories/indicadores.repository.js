const { pool } = require('../config/base-datos');

function filtroVendedor(vendedor) {
  return vendedor ? { sql: ' AND v.id_vendedor = ?', parametros: [Number(vendedor)] } : { sql: '', parametros: [] };
}

async function consultarPeriodo({ desde, hasta, vendedor }, connection = pool) {
  const filtro = filtroVendedor(vendedor);
  const [totales] = await connection.execute(
    `SELECT COALESCE(SUM(v.valor_total), 0) AS total_ventas
     FROM Ventas v
     WHERE v.estado <> 'ANULADA'
       AND v.fecha_creacion >= ?
       AND v.fecha_creacion < ?${filtro.sql}`,
    [desde, hasta, ...filtro.parametros]
  );
  const [semanas] = await connection.execute(
    `SELECT YEARWEEK(v.fecha_creacion, 3) AS semana,
            MIN(DATE(v.fecha_creacion)) AS inicio_semana,
            SUM(v.valor_total) AS total_ventas
     FROM Ventas v
     WHERE v.estado <> 'ANULADA'
       AND v.fecha_creacion >= ?
       AND v.fecha_creacion < ?${filtro.sql}
     GROUP BY YEARWEEK(v.fecha_creacion, 3)
     ORDER BY semana`,
    [desde, hasta, ...filtro.parametros]
  );
  return { total_ventas: Number(totales[0].total_ventas), semanas };
}

async function listarVentasProducto({ desde, hasta, vendedor }, connection = pool) {
  const filtro = filtroVendedor(vendedor);
  const [filas] = await connection.execute(
    `SELECT p.id AS id_producto,
            p.nombre AS producto,
            SUM(dv.cantidad) AS unidades_vendidas,
            SUM(dv.precio_total) AS valor_vendido,
            COALESCE(MAX(i.cantidad), 0) AS existencia_actual
     FROM Ventas v
     INNER JOIN Detalle_Venta dv ON dv.Ventas_id = v.id
     INNER JOIN Producto p ON p.id = dv.Producto_id
     LEFT JOIN Inventario i ON i.Producto_id = p.id
     WHERE v.estado <> 'ANULADA'
       AND v.fecha_creacion >= ?
       AND v.fecha_creacion < ?${filtro.sql}
     GROUP BY p.id, p.nombre
     ORDER BY valor_vendido DESC, p.id`,
    [desde, hasta, ...filtro.parametros]
  );
  return filas;
}

async function listarVentasPorCategoria({ desde, hasta }, connection = pool) {
  const [filas] = await connection.execute(
    `SELECT c.id AS id_categoria,
            c.nombre AS categoria,
            SUM(dv.cantidad) AS unidades_vendidas,
            SUM(dv.precio_total) AS valor_vendido
     FROM Ventas v
     INNER JOIN Detalle_Venta dv ON dv.Ventas_id = v.id
     INNER JOIN Producto p ON p.id = dv.Producto_id
     INNER JOIN Categoria c ON c.id = p.Categoria_id
     WHERE v.estado <> 'ANULADA'
       AND v.fecha_creacion >= ?
       AND v.fecha_creacion < ?
     GROUP BY c.id, c.nombre
     ORDER BY valor_vendido DESC, c.id`,
    [desde, hasta]
  );
  return filas;
}

async function consultarTotalesMes({ desde, hasta }, connection = pool) {
  const [compras] = await connection.execute(
    `SELECT COALESCE(SUM(c.valor_total), 0) AS total_compras
     FROM Compras c
     WHERE COALESCE(c.estado, 'registrada') <> 'anulada'
       AND c.fecha_creacion >= ?
       AND c.fecha_creacion < ?`,
    [desde, hasta]
  );
  const [ventas] = await connection.execute(
    `SELECT COALESCE(SUM(v.valor_total), 0) AS total_ventas
     FROM Ventas v
     WHERE v.estado <> 'ANULADA'
       AND v.fecha_creacion >= ?
       AND v.fecha_creacion < ?`,
    [desde, hasta]
  );
  const [costos] = await connection.execute(
    `SELECT COALESCE(SUM(dv.cantidad * COALESCE(dv.costo_unitario, p.precio_compra)), 0)
              AS total_costo
     FROM Ventas v
     INNER JOIN Detalle_Venta dv ON dv.Ventas_id = v.id
     INNER JOIN Producto p ON p.id = dv.Producto_id
     WHERE v.estado <> 'ANULADA'
       AND v.fecha_creacion >= ?
       AND v.fecha_creacion < ?`,
    [desde, hasta]
  );
  return {
    total_compras: Number(compras[0].total_compras),
    total_ventas: Number(ventas[0].total_ventas),
    total_costo: Number(costos[0].total_costo),
  };
}

async function listarExistenciasPorCategoria(connection = pool) {
  const [filas] = await connection.execute(
    `SELECT c.id AS id_categoria,
            c.nombre AS categoria,
            COALESCE(SUM(i.cantidad), 0) AS unidades_en_existencia
     FROM Categoria c
     LEFT JOIN Producto p ON p.Categoria_id = c.id
     LEFT JOIN Inventario i ON i.Producto_id = p.id
     GROUP BY c.id, c.nombre
     ORDER BY unidades_en_existencia DESC, c.id`
  );
  return filas;
}

module.exports = {
  consultarPeriodo,
  listarVentasProducto,
  listarVentasPorCategoria,
  consultarTotalesMes,
  listarExistenciasPorCategoria,
};
