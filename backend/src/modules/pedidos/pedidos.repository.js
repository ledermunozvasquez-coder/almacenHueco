/**
 * Repositorio de Pedidos
 * Contiene solo consultas SQL parametrizadas con mysql2/promise.
 * No contiene reglas de negocio.
 */

const { pool } = require('../../config/db');

/**
 * Crear un pedido con sus detalles en una transacción.
 * @param {Object} datosPedido - { Clientes_id, Usuario_id, metodo_pago, subtotal, iva, total, requiere_envio, detalles: [{Producto_id, cantidad, precio_unitario, precio_total}] }
 * @param {import('mysql2/promise').Connection} connection - Conexión de transacción
 */
async function crearPedidoConDetalles(datosPedido, connection) {
  const {
    Clientes_id, Usuario_id, metodo_pago, subtotal, iva, total, requiere_envio = false,
    detalles
  } = datosPedido;

  const [resultado] = await connection.query(
    `INSERT INTO Pedidos (
      codigo, fecha_pedido, observaciones, estado, fecha_vencimiento,
      fecha_creacion, fecha_actualizacion, Clientes_id, Usuario_id,
      metodo_pago, subtotal, iva, total, total_abonado, saldo, requiere_envio
    ) VALUES (?, NOW(), ?, 'pendiente', NULL, NOW(), NOW(), ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    [
      `PED-${Date.now().toString().slice(-6)}`,
      datosPedido.observaciones || null,
      Clientes_id, Usuario_id, metodo_pago,
      subtotal, iva, total, total, requiere_envio ? 1 : 0
    ]
  );

  const idPedido = resultado.insertId;

  for (const detalle of detalles) {
    await connection.query(
      `INSERT INTO Detalle_pedido (Producto_id, cantidad, precio_unitario, precio_total, Pedidos_id)
       VALUES (?, ?, ?, ?, ?)`,
      [detalle.Producto_id, detalle.cantidad, detalle.precio_unitario, detalle.precio_total, idPedido]
    );

    // Reservar stock en Producto.stock_reservado
    await connection.query(
      `UPDATE Producto SET stock_reservado = stock_reservado + ? WHERE id = ?`,
      [detalle.cantidad, detalle.Producto_id]
    );
  }

  return idPedido;
}

/**
 * Obtener un pedido por ID con sus detalles.
 */
async function obtenerPedidoPorId(idPedido) {
  const [pedidos] = await pool.query(
    `SELECT p.*, c.primer_nombre AS cliente_nombre, u.primer_nombre AS vendedor_nombre
     FROM Pedidos p
     JOIN Clientes c ON p.Clientes_id = c.id
     JOIN Usuario u ON p.Usuario_id = u.id
     WHERE p.id = ?`,
    [idPedido]
  );

  if (pedidos.length === 0) return null;

  const [detalles] = await pool.query(
    `SELECT dp.*, pr.nombre AS producto_nombre
     FROM Detalle_pedido dp
     JOIN Producto pr ON dp.Producto_id = pr.id
     WHERE dp.Pedidos_id = ?`,
    [idPedido]
  );

  return { ...pedidos[0], detalles };
}

/**
 * Listar pedidos con paginación y filtros.
 */
async function listarPedidos({ page = 1, limit = 10, estado, q, desde, hasta, cliente, soloMisPedidos = null }) {
  const offset = (page - 1) * limit;
  let where = 'WHERE 1=1';
  const params = [];

  if (estado) {
    where += ' AND p.estado = ?';
    params.push(estado);
  }
  if (q) {
    where += ' AND (p.codigo LIKE ? OR c.primer_nombre LIKE ?)';
    params.push(`%${q}%`, `%${q}%`);
  }
  if (desde) {
    where += ' AND p.fecha_pedido >= ?';
    params.push(desde);
  }
  if (hasta) {
    where += ' AND p.fecha_pedido <= ?';
    params.push(hasta);
  }
  if (cliente) {
    where += ' AND p.Clientes_id = ?';
    params.push(cliente);
  }
  if (soloMisPedidos !== null) {
    where += ' AND p.Clientes_id = ?';
    params.push(soloMisPedidos);
  }

  const [rows] = await pool.query(
    `SELECT p.*, c.primer_nombre AS cliente_nombre
     FROM Pedidos p
     JOIN Clientes c ON p.Clientes_id = c.id
     ${where}
     ORDER BY p.fecha_creacion DESC
     LIMIT ? OFFSET ?`,
    [...params, parseInt(limit), parseInt(offset)]
  );

  const [totalResult] = await pool.query(
    `SELECT COUNT(*) AS total FROM Pedidos p JOIN Clientes c ON p.Clientes_id = c.id ${where}`,
    params
  );

  return {
    data: rows,
    meta: { page: parseInt(page), limit: parseInt(limit), total: totalResult[0].total }
  };
}

/**
 * Obtener pedidos de un cliente específico.
 */
async function obtenerPedidosDeCliente(idCliente, { page = 1, limit = 10 }) {
  return listarPedidos({ page, limit, cliente: idCliente });
}

/**
 * Actualizar el estado de un pedido.
 */
async function actualizarEstadoPedido(idPedido, estado, datosAdicionales = {}) {
  const { fecha_confirmacion, total_abonado, saldo } = datosAdicionales;

  let query = `UPDATE Pedidos SET estado = ?, fecha_actualizacion = NOW()`;
  const params = [estado];

  if (estado === 'confirmado' && fecha_confirmacion) {
    query += ', fecha_confirmacion = ?';
    params.push(fecha_confirmacion);
  }
  if (total_abonado !== undefined) {
    query += ', total_abonado = ?';
    params.push(total_abonado);
  }
  if (saldo !== undefined) {
    query += ', saldo = ?';
    params.push(saldo);
  }

  query += ' WHERE id = ?';
  params.push(idPedido);

  const [resultado] = await pool.query(query, params);
  return resultado.affectedRows > 0;
}

/**
 * Anular un pedido y liberar stock reservado en una transacción.
 * @param {number} idPedido
 * @param {string} motivo_anulacion
 * @param {import('mysql2/promise').Connection} connection
 */
async function anularPedido(idPedido, motivo_anulacion, connection) {
  await connection.query(
    `UPDATE Pedidos SET estado = 'anulado', motivo_anulacion = ?, fecha_actualizacion = NOW() WHERE id = ?`,
    [motivo_anulacion, idPedido]
  );

  // Obtener detalles para liberar stock_reservado
  const [detalles] = await connection.query(
    `SELECT Producto_id, cantidad FROM Detalle_pedido WHERE Pedidos_id = ?`,
    [idPedido]
  );

  for (const detalle of detalles) {
    await connection.query(
      `UPDATE Producto SET stock_reservado = GREATEST(stock_reservado - ?, 0) WHERE id = ?`,
      [detalle.cantidad, detalle.Producto_id]
    );
  }
}

/**
 * Registrar envío de un pedido.
 */
async function registrarEnvio(idPedido, transportadora, numero_guia, requiere_envio = true) {
  const [resultado] = await pool.query(
    `UPDATE Pedidos SET requiere_envio = ?, transportadora = ?, numero_guia = ?, fecha_actualizacion = NOW() WHERE id = ?`,
    [requiere_envio ? 1 : 0, transportadora, numero_guia, idPedido]
  );
  return resultado.affectedRows > 0;
}

/**
 * Obtener pedidos confirmados sin crédito cuyo vencimiento expiró (para tarea programada HU-77).
 */
async function obtenerPedidosVencidos() {
  const [rows] = await pool.query(
    `SELECT p.* FROM Pedidos p
     WHERE p.estado = 'confirmado'
       AND p.metodo_pago != 'credito'
       AND p.saldo > 0
       AND p.fecha_vencimiento IS NOT NULL
       AND p.fecha_vencimiento < NOW()`
  );
  return rows;
}

/**
 * Obtener pedidos que vencen en las próximas N horas (alerta HU-77).
 */
async function obtenerPedidosPorVencer(horas = 2) {
  const [rows] = await pool.query(
    `SELECT p.*, c.primer_nombre AS cliente_nombre, c.correo AS cliente_correo
     FROM Pedidos p
     JOIN Clientes c ON p.Clientes_id = c.id
     WHERE p.estado = 'confirmado'
       AND p.metodo_pago != 'credito'
       AND p.saldo > 0
       AND p.fecha_vencimiento IS NOT NULL
       AND p.fecha_vencimiento BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL ? HOUR)`,
    [horas]
  );
  return rows;
}

/**
 * Obtener stock disponible de un producto (cantidad - stock_reservado).
 */
async function obtenerStockDisponible(idProducto) {
  const [rows] = await pool.query(
    `SELECT i.cantidad, p.stock_reservado,
            (i.cantidad - p.stock_reservado) AS stock_disponible
     FROM Inventario i
     JOIN Producto p ON i.Producto_id = p.id
     WHERE p.id = ?`,
    [idProducto]
  );
  return rows[0] || null;
}

/**
 * Actualizar stock_reservado de un producto.
 */
async function actualizarStockReservado(idProducto, nuevaReserva, connection) {
  await connection.query(
    `UPDATE Producto SET stock_reservado = ? WHERE id = ?`,
    [nuevaReserva, idProducto]
  );
}

/**
 * Registrar movimiento de inventario.
 */
async function registrarMovimientoInventario(idInventario, tipoMovimiento, cantidad, motivo, idUsuario, connection) {
  await connection.query(
    `INSERT INTO Movimiento_Inventario (tipo_movimiento, cantidad, motivo, fecha, Inventario_id, Usuario_id)
     VALUES (?, ?, ?, NOW(), ?, ?)`,
    [tipoMovimiento, cantidad, motivo, idInventario, idUsuario]
  );
}

/**
 * Obtener el id de inventario de un producto.
 */
async function obtenerInventarioIdPorProducto(idProducto) {
  const [rows] = await pool.query(
    `SELECT id FROM Inventario WHERE Producto_id = ?`,
    [idProducto]
  );
  return rows[0] ? rows[0].id : null;
}

module.exports = {
  crearPedidoConDetalles,
  obtenerPedidoPorId,
  listarPedidos,
  obtenerPedidosDeCliente,
  actualizarEstadoPedido,
  anularPedido,
  registrarEnvio,
  obtenerPedidosVencidos,
  obtenerPedidosPorVencer,
  obtenerStockDisponible,
  actualizarStockReservado,
  registrarMovimientoInventario,
  obtenerInventarioIdPorProducto
};
