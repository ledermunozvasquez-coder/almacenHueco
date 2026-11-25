/**
 * Repositorio de Ventas
 * Contiene solo consultas SQL parametrizadas con mysql2/promise.
 */

const { pool } = require('../../config/db');

/**
 * Crear una venta en proceso (no confirmada).
 */
async function crearVenta(datosVenta) {
  const {
    Clientes_id, id_vendedor, metodo_pago, subtotal, iva, total,
    id_pedido, tipo_transaccion, estado = 'en_proceso'
  } = datosVenta;

  const [resultado] = await pool.query(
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
async function agregarProductoVenta(idVenta, producto, idVendedor) {
  const { Producto_id, cantidad, precio_unitario } = producto;
  const precio_total = precio_unitario * cantidad;

  const [resultado] = await pool.query(
    `INSERT INTO Detalle_Venta (cantidad, precio_unitario, precio_total, Ventas_id, Producto_id, costo_unitario)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [cantidad, precio_unitario, precio_total, idVenta, Producto_id, precio_unitario]
  );

  // Recalcular totales de la venta
  const [detalles] = await pool.query(
    `SELECT precio_total FROM Detalle_Venta WHERE Ventas_id = ?`,
    [idVenta]
  );
  let nuevoSubtotal = 0;
  for (const d of detalles) nuevoSubtotal += parseFloat(d.precio_total);
  const nuevoIva = Math.round(nuevoSubtotal * 0.19 * 100) / 100; // IVA pendiente TBD-04
  const nuevoTotal = nuevoSubtotal + nuevoIva;

  await pool.query(
    `UPDATE Ventas SET subtotal = ?, iva = ?, valor_total = ?, fecha_actualizacion = NOW() WHERE id = ?`,
    [nuevoSubtotal, nuevoIva, nuevoTotal, idVenta]
  );

  return resultado.insertId;
}

/**
 * Quitar un producto de una venta en proceso.
 */
async function quitarProductoVenta(idVenta, idProducto) {
  await pool.query(
    `DELETE FROM Detalle_Venta WHERE Ventas_id = ? AND Producto_id = ?`,
    [idVenta, idProducto]
  );

  // Recalcular totales
  const [detalles] = await pool.query(
    `SELECT precio_total FROM Detalle_Venta WHERE Ventas_id = ?`,
    [idVenta]
  );
  let nuevoSubtotal = 0;
  for (const d of detalles) nuevoSubtotal += parseFloat(d.precio_total);
  const nuevoIva = Math.round(nuevoSubtotal * 0.19 * 100) / 100;
  const nuevoTotal = nuevoSubtotal + nuevoIva;

  await pool.query(
    `UPDATE Ventas SET subtotal = ?, iva = ?, valor_total = ?, fecha_actualizacion = NOW() WHERE id = ?`,
    [nuevoSubtotal, nuevoIva, nuevoTotal, idVenta]
  );
}

/**
 * Obtener una venta por ID con sus detalles.
 */
async function obtenerVentaPorId(idVenta) {
  const [ventas] = await pool.query(
    `SELECT v.*, cl.primer_nombre AS cliente_nombre, u.primer_nombre AS vendedor_nombre
     FROM Ventas v
     JOIN Clientes cl ON v.Clientes_id = cl.id
     LEFT JOIN Usuario u ON v.id_vendedor = u.id
     WHERE v.id = ?`,
    [idVenta]
  );
  if (ventas.length === 0) return null;

  const [detalles] = await pool.query(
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
    where += ' AND v.fecha_creacion <= ?';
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
async function confirmarVenta(idVenta, idVendedor) {
  const [resultado] = await pool.query(
    `UPDATE Ventas SET estado = 'confirmada', fecha_actualizacion = NOW() WHERE id = ?`,
    [idVenta]
  );
  return resultado.affectedRows > 0;
}

/**
 * Anular una venta (devolver existencias).
 */
async function anularVenta(idVenta, motivo, idUsuario) {
  const [resultado] = await pool.query(
    `UPDATE Ventas SET estado = 'anulada', fecha_actualizacion = NOW() WHERE id = ?`,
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
       AND v.fecha_creacion <= ?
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
       AND v.fecha_creacion <= ?
     GROUP BY cat.id, cat.nombre
     ORDER BY valor_total DESC`,
    [desde, hasta]
  );
  return rows;
}

module.exports = {
  crearVenta,
  agregarProductoVenta,
  quitarProductoVenta,
  obtenerVentaPorId,
  listarVentas,
  confirmarVenta,
  anularVenta,
  obtenerVentasParaIndicadores,
  obtenerVentasPorCategoria
};
