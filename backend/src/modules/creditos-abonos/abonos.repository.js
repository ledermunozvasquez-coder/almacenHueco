/**
 * Repositorio de Abonos
 * Contiene solo consultas SQL parametrizadas con mysql2/promise.
 */

const { pool } = require('../../config/db');

/**
 * Crear un abono.
 */
async function crearAbono(datosAbono) {
  const {
    id_pedido, id_cliente, metodo_pago, monto, fecha,
    soporte_url, estado = 'pendiente', registrado_por = 'bodega',
    nota_credito, codigo, Credito_id, Metodos_de_pago_id
  } = datosAbono;

  const fechaSql = fecha ? '?' : 'NOW()';
  const params = [
    codigo || `ABO-${Date.now().toString().slice(-6)}`,
    monto
  ];
  if (fecha) params.push(fecha);
  params.push(
    datosAbono.observaciones || null,
    Credito_id || null,
    Metodos_de_pago_id || null,
    id_pedido,
    id_cliente,
    metodo_pago,
    soporte_url || null,
    estado,
    registrado_por,
    nota_credito || null
  );

  const [resultado] = await pool.query(
    `INSERT INTO Abonos (
      codigo, monto, fecha, observaciones, Credito_id, Metodos_de_pago_id,
      id_pedido, id_cliente, metodo_pago, soporte_url, estado, registrado_por, nota_credito
    ) VALUES (?, ?, ${fechaSql}, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    params
  );
  return resultado.insertId;
}

/**
 * Obtener un abono por ID con detalles.
 */
async function obtenerAbonoPorId(idAbono) {
  const [abonos] = await pool.query(
    `SELECT a.*, p.codigo AS pedido_codigo, cl.primer_nombre AS cliente_nombre
     FROM Abonos a
     LEFT JOIN Pedidos p ON a.id_pedido = p.id
     LEFT JOIN Clientes cl ON a.id_cliente = cl.id
     WHERE a.id = ?`,
    [idAbono]
  );
  return abonos[0] || null;
}

/**
 * Listar abonos con paginación y filtros.
 */
async function listarAbonos({ page = 1, limit = 10, cliente, estado, q }) {
  const offset = (page - 1) * limit;
  let where = 'WHERE 1=1';
  const params = [];

  if (cliente) {
    where += ' AND a.id_cliente = ?';
    params.push(cliente);
  }
  if (estado) {
    where += ' AND a.estado = ?';
    params.push(estado);
  }
  if (q) {
    where += ' AND (a.codigo LIKE ? OR cl.primer_nombre LIKE ?)';
    params.push(`%${q}%`, `%${q}%`);
  }

  const [rows] = await pool.query(
    `SELECT a.*, p.codigo AS pedido_codigo, cl.primer_nombre AS cliente_nombre
     FROM Abonos a
     LEFT JOIN Pedidos p ON a.id_pedido = p.id
     LEFT JOIN Clientes cl ON a.id_cliente = cl.id
     ${where}
     ORDER BY a.fecha DESC
     LIMIT ? OFFSET ?`,
    [...params, parseInt(limit), parseInt(offset)]
  );

  const [totalResult] = await pool.query(
    `SELECT COUNT(*) AS total FROM Abonos a
     LEFT JOIN Pedidos p ON a.id_pedido = p.id
     LEFT JOIN Clientes cl ON a.id_cliente = cl.id ${where}`,
    params
  );

  return {
    data: rows,
    meta: { page: parseInt(page), limit: parseInt(limit), total: totalResult[0].total }
  };
}

/**
 * Verificar o rechazar un abono pendiente.
 */
async function verificarAbono(idAbono, nuevoEstado, motivo, Usuario_id) {
  const [resultado] = await pool.query(
    `UPDATE Abonos SET estado = ?, observaciones = ?, fecha_actualizacion = NOW()
     WHERE id = ?`,
    [nuevoEstado, motivo || null, idAbono]
  );
  return resultado.affectedRows > 0;
}

/**
 * Anular un abono.
 */
async function anularAbono(idAbono, motivo_anulacion, Usuario_id) {
  return verificarAbono(idAbono, 'anulado', motivo_anulacion, Usuario_id);
}

/**
 * Obtener abonos pendientes de verificación.
 */
async function obtenerAbonosPendientes() {
  const [rows] = await pool.query(
    `SELECT a.*, p.codigo AS pedido_codigo, cl.primer_nombre AS cliente_nombre
     FROM Abonos a
     LEFT JOIN Pedidos p ON a.id_pedido = p.id
     LEFT JOIN Clientes cl ON a.id_cliente = cl.id
     WHERE a.estado = 'pendiente'
     ORDER BY a.fecha ASC`
  );
  return rows;
}

/**
 * Obtener el saldo pendiente de un pedido.
 */
async function obtenerSaldoPedido(idPedido) {
  const [rows] = await pool.query(
    `SELECT total, total_abonado, saldo FROM Pedidos WHERE id = ?`,
    [idPedido]
  );
  return rows[0] || null;
}

/**
 * Actualizar saldo de un pedido.
 */
async function actualizarSaldoPedido(idPedido, total_abonado, saldo, connection) {
  await connection.query(
    `UPDATE Pedidos SET total_abonado = ?, saldo = ?, fecha_actualizacion = NOW() WHERE id = ?`,
    [total_abonado, saldo, idPedido]
  );
}

/**
 * Actualizar saldo pendiente de un crédito.
 */
async function actualizarSaldoCredito(idCredito, saldo_pendiente, connection) {
  await connection.query(
    `UPDATE Credito SET saldo_pendiente = ?, fecha_actualizacion = NOW() WHERE id = ?`,
    [saldo_pendiente, idCredito]
  );
}

/**
 * Obtener el crédito asociado a un pedido.
 */
async function obtenerCreditoPorPedido(idPedido) {
  const [rows] = await pool.query(
    `SELECT c.id, c.saldo_pendiente FROM Credito c
     JOIN Pedidos p ON c.Clientes_id = p.Clientes_id
     WHERE p.id = ? AND c.estado_credito = 'habilitado'
     ORDER BY c.fecha_creacion DESC LIMIT 1`,
    [idPedido]
  );
  return rows[0] || null;
}

module.exports = {
  crearAbono,
  obtenerAbonoPorId,
  listarAbonos,
  verificarAbono,
  anularAbono,
  obtenerAbonosPendientes,
  obtenerSaldoPedido,
  actualizarSaldoPedido,
  actualizarSaldoCredito,
  obtenerCreditoPorPedido
};
