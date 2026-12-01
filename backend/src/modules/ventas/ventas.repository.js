/**
 * Repositorio de Ventas
 * Contiene solo consultas SQL parametrizadas con mysql2/promise.
 */

const { pool } = require('../../config/db');

/**
 * Crear una venta en proceso (no confirmada).
 */
async function crearVenta(datosVenta, connection = pool) {
  const {
    Clientes_id, id_vendedor, metodo_pago, subtotal, iva, total,
    id_pedido, tipo_transaccion, estado = 'en_proceso'
  } = datosVenta;

  const [resultado] = await connection.query(
    `INSERT INTO Ventas (
      codigo, valor_total, pago, saldo_pendiente, fecha_creacion,
      fecha_actualizacion, tipo_transaccion, estado, Clientes_id,
      Metodos_de_pago_id, Credito_id, subtotal, iva, id_vendedor, id_pedido
    ) VALUES (?, ?, ?, ?, NOW(), NOW(), ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      `VEN-${Date.now().toString().slice(-6)}`,
      total, total, 0, // pago = total al crear, saldo_pendiente = 0 inicial
      tipo_transaccion || metodo_pago, estado, Clientes_id,
      datosVenta.Metodos_de_pago_id || null, datosVenta.Credito_id || null,
      subtotal, iva, id_vendedor, id_pedido || null
    ]
  );
  return resultado.insertId;
}

/**
 * Agregar productos a una venta en proceso.
 */
async function agregarProductoVenta(idVenta, producto, idVendedor, connection = pool) {
  const { Producto_id, cantidad, precio_unitario } = producto;
  const precio_total = precio_unitario * cantidad;

  const [resultado] = await connection.query(
    `INSERT INTO Detalle_Venta (cantidad, precio_unitario, precio_total, Ventas_id, Producto_id)
     VALUES (?, ?, ?, ?, ?)`,
    [cantidad, precio_unitario, precio_total, idVenta, Producto_id]
  );

  // Recalcular totales de la venta
  const [detalles] = await connection.query(
    `SELECT precio_total FROM Detalle_Venta WHERE Ventas_id = ?`,
    [idVenta]
  );
  let nuevoSubtotal = 0;
  for (const d of detalles) nuevoSubtotal += parseFloat(d.precio_total);
  const nuevoIva = Math.round(nuevoSubtotal * 0.19 * 100) / 100; // IVA pendiente TBD-04
  const nuevoTotal = nuevoSubtotal + nuevoIva;

  await connection.query(
    `UPDATE Ventas SET subtotal = ?, iva = ?, valor_total = ?, fecha_actualizacion = NOW() WHERE id = ?`,
    [nuevoSubtotal, nuevoIva, nuevoTotal, idVenta]
  );

  return resultado.insertId;
}

/**
 * Quitar un producto de una venta en proceso.
 */
async function quitarProductoVenta(idVenta, idProducto, connection = pool) {
  await connection.query(
    `DELETE FROM Detalle_Venta WHERE Ventas_id = ? AND Producto_id = ?`,
    [idVenta, idProducto]
  );

  // Recalcular totales
  const [detalles] = await connection.query(
    `SELECT precio_total FROM Detalle_Venta WHERE Ventas_id = ?`,
    [idVenta]
  );
  let nuevoSubtotal = 0;
  for (const d of detalles) nuevoSubtotal += parseFloat(d.precio_total);
  const nuevoIva = Math.round(nuevoSubtotal * 0.19 * 100) / 100;
  const nuevoTotal = nuevoSubtotal + nuevoIva;

  await connection.query(
    `UPDATE Ventas SET subtotal = ?, iva = ?, valor_total = ?, fecha_actualizacion = NOW() WHERE id = ?`,
    [nuevoSubtotal, nuevoIva, nuevoTotal, idVenta]
  );
}

/**
 * Obtener una venta por ID con sus detalles.
 */
async function obtenerVentaPorId(idVenta, connection = pool, bloquear = false) {
  const lockClause = bloquear && connection !== pool ? ' FOR UPDATE' : '';
  const [ventas] = await connection.query(
    `SELECT v.*, cl.primer_nombre AS cliente_nombre, u.primer_nombre AS vendedor_nombre
     FROM Ventas v
     JOIN Clientes cl ON v.Clientes_id = cl.id
     LEFT JOIN Usuario u ON v.id_vendedor = u.id
     WHERE v.id = ?${lockClause}`,
    [idVenta]
  );
  if (ventas.length === 0) return null;

  const [detalles] = await connection.query(
    `SELECT dv.*, pr.nombre AS producto_nombre
     FROM Detalle_Venta dv
     JOIN Producto pr ON dv.Producto_id = pr.id
     WHERE dv.Ventas_id = ?`, [idVenta]
  );

  return { ...ventas[0], detalles };
}

/**
 * Listar ventas con paginación y filtros.
 */
async function listarVentas({ page = 1, limit = 10, desde, hasta, cliente, estado, q }) {
  const offset = (page - 1) * limit;
  let where = 'WHERE 1=1';
  const params = [];

  if (desde) {
    where += ' AND v.fecha_creacion >= ?';
    params.push(desde);
  }
  if (hasta) {
    where += ' AND v.fecha_creacion < DATE_ADD(?, INTERVAL 1 DAY)';
    params.push(hasta);
  }
  if (cliente) {
    where += ' AND v.Clientes_id = ?';
    params.push(cliente);
  }
  if (estado) {
    where += ' AND v.estado = ?';
    params.push(estado);
  }
  if (q) {
    where += ' AND (v.codigo LIKE ? OR cl.primer_nombre LIKE ?)';
    params.push(`%${q}%`, `%${q}%`);
  }

  const [rows] = await pool.query(
    `SELECT v.*, cl.primer_nombre AS cliente_nombre
     FROM Ventas v
     JOIN Clientes cl ON v.Clientes_id = cl.id
     ${where}
     ORDER BY v.fecha_creacion DESC
     LIMIT ? OFFSET ?`,
    [...params, parseInt(limit), parseInt(offset)]
  );

  const [totalResult] = await pool.query(
    `SELECT COUNT(*) AS total FROM Ventas v JOIN Clientes cl ON v.Clientes_id = cl.id ${where}`,
    params
  );

  return {
    data: rows,
    meta: { page: parseInt(page), limit: parseInt(limit), total: totalResult[0].total }
  };
}

/**
 * Confirmar una venta (descontar existencias).
 */
async function confirmarVenta(idVenta, idVendedor, connection = pool) {
  const [resultado] = await connection.query(
    `UPDATE Ventas SET estado = 'confirmada', fecha_actualizacion = NOW()
     WHERE id = ? AND estado = 'en_proceso'`,
    [idVenta]
  );
  return resultado.affectedRows > 0;
}

/**
 * Anular una venta (devolver existencias).
 */
async function anularVenta(idVenta, motivo, idUsuario, connection = pool) {
  const [resultado] = await connection.query(
    `UPDATE Ventas SET estado = 'anulada', fecha_actualizacion = NOW()
     WHERE id = ? AND estado IN ('en_proceso', 'confirmada')`,
    [idVenta]
  );
  return resultado.affectedRows > 0;
}

/**
 * Obtener ventas para indicadores (Desempeño).
 */
async function obtenerVentasParaIndicadores(desde, hasta) {
  const [rows] = await pool.query(
    `SELECT v.*, cl.primer_nombre AS cliente_nombre, u.primer_nombre AS vendedor_nombre
     FROM Ventas v
     JOIN Clientes cl ON v.Clientes_id = cl.id
     LEFT JOIN Usuario u ON v.id_vendedor = u.id
     WHERE v.estado = 'confirmada'
       AND v.fecha_creacion >= ?
       AND v.fecha_creacion < DATE_ADD(?, INTERVAL 1 DAY)
     ORDER BY v.fecha_creacion`,
    [desde, hasta]
  );
  return rows;
}

/**
 * Obtener ventas agrupadas por categoría para indicadores.
 */
async function obtenerVentasPorCategoria(desde, hasta) {
  const [rows] = await pool.query(
    `SELECT cat.nombre AS categoria,
            SUM(dv.cantidad) AS unidades_vendidas,
            SUM(dv.precio_total) AS valor_total
     FROM Detalle_Venta dv
     JOIN Ventas v ON dv.Ventas_id = v.id
     JOIN Producto p ON dv.Producto_id = p.id
     JOIN Categoria cat ON p.Categoria_id = cat.id
     WHERE v.estado = 'confirmada'
       AND v.fecha_creacion >= ?
       AND v.fecha_creacion < DATE_ADD(?, INTERVAL 1 DAY)
     GROUP BY cat.id, cat.nombre
     ORDER BY valor_total DESC`,
    [desde, hasta]
  );
  return rows;
}

/**
 * Obtener el id de inventario de un producto.
 */
async function obtenerInventarioIdPorProducto(idProducto, connection = pool) {
  const [rows] = await connection.query(
    `SELECT id FROM Inventario WHERE Producto_id = ?`,
    [idProducto]
  );
  return rows[0] ? rows[0].id : null;
}

/**
 * Descontar stock físico de un producto por una venta confirmada.
 * Registra el movimiento de inventario (tipo 'venta').
 */
async function obtenerStockDisponible(idProducto, connection = pool, bloquear = false) {
  const lockClause = bloquear && connection !== pool ? ' FOR UPDATE' : '';
  const [rows] = await connection.query(
    `SELECT i.id, i.cantidad, p.stock_reservado,
            i.cantidad - p.stock_reservado AS stock_disponible
     FROM Inventario i
     JOIN Producto p ON p.id = i.Producto_id
     WHERE p.id = ?${lockClause}`,
    [idProducto]
  );
  return rows[0] || null;
}

async function obtenerVentaPorPedido(idPedido, connection = pool, bloquear = false) {
  const lockClause = bloquear && connection !== pool ? ' FOR UPDATE' : '';
  const [rows] = await connection.query(
    `SELECT id, estado FROM Ventas
     WHERE id_pedido = ? AND LOWER(estado) <> 'anulada'
     LIMIT 1${lockClause}`,
    [idPedido]
  );
  return rows[0] || null;
}

async function descontarStockVenta(idInventario, cantidad, motivo, idUsuario, connection, reservadoPorPedido = false) {
  const condition = reservadoPorPedido
    ? 'i.cantidad >= ?'
    : 'i.cantidad - p.stock_reservado >= ?';
  const [resultado] = await connection.query(
    `UPDATE Inventario i
     JOIN Producto p ON p.id = i.Producto_id
     SET i.cantidad = i.cantidad - ?, i.fecha_actualizacion = NOW()
     WHERE i.id = ? AND ${condition}`,
    [cantidad, idInventario, cantidad]
  );
  if (resultado.affectedRows !== 1) return false;
  await connection.query(
    `INSERT INTO Movimiento_Inventario (tipo_movimiento, cantidad, motivo, fecha, Inventario_id, Usuario_id)
     VALUES ('venta', ?, ?, NOW(), ?, ?)`,
    [cantidad, motivo, idInventario, idUsuario]
  );
  return true;
}

/**
 * Devolver stock físico al inventario al anular una venta.
 * Registra el movimiento de inventario (tipo 'anulacion').
 */
async function devolverStockVenta(idInventario, cantidad, motivo, idUsuario, connection) {
  await connection.query(
    `UPDATE Inventario SET cantidad = cantidad + ?, fecha_actualizacion = NOW() WHERE id = ?`,
    [cantidad, idInventario]
  );
  await connection.query(
    `INSERT INTO Movimiento_Inventario (tipo_movimiento, cantidad, motivo, fecha, Inventario_id, Usuario_id)
     VALUES ('anulacion', ?, ?, NOW(), ?, ?)`,
    [cantidad, motivo, idInventario, idUsuario]
  );
}

async function liberarReservaPedido(idProducto, cantidad, connection) {
  const [resultado] = await connection.query(
    `UPDATE Producto SET stock_reservado = stock_reservado - ?
     WHERE id = ? AND stock_reservado >= ?`,
    [cantidad, idProducto, cantidad]
  );
  return resultado.affectedRows === 1;
}

async function restaurarReservaPedido(idProducto, cantidad, connection) {
  const [resultado] = await connection.query(
    `UPDATE Producto p
     JOIN Inventario i ON i.Producto_id = p.id
     SET p.stock_reservado = p.stock_reservado + ?
     WHERE p.id = ? AND i.cantidad - p.stock_reservado >= ?`,
    [cantidad, idProducto, cantidad]
  );
  return resultado.affectedRows === 1;
}

module.exports = {
  crearVenta,
  agregarProductoVenta,
  quitarProductoVenta,
  obtenerVentaPorId,
  obtenerVentaPorPedido,
  listarVentas,
  confirmarVenta,
  anularVenta,
  obtenerVentasParaIndicadores,
  obtenerVentasPorCategoria,
  obtenerInventarioIdPorProducto,
  obtenerStockDisponible,
  descontarStockVenta,
  devolverStockVenta,
  liberarReservaPedido,
  restaurarReservaPedido
};
