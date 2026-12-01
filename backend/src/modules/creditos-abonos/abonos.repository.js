/**
 * Repositorio de Abonos
 * Contiene solo consultas SQL parametrizadas con mysql2/promise.
 */

const { pool } = require('../../config/db');

/**
 * Crear un abono.
 */
async function crearAbono(datosAbono, connection = pool) {
  const {
    id_pedido, id_cliente, metodo_pago, monto, fecha,
    soporte_url, estado = 'pendiente', registrado_por = 'bodega',
    nota_credito, codigo, Credito_id, Metodos_de_pago_id
  } = datosAbono;
  if (Credito_id === undefined || Credito_id === null) {
    const error = new Error(
      'El SQL actual requiere asociar cada abono con un crédito; falta una decisión para abonos sin crédito'
    );
    error.statusCode = 501;
    error.errorCode = 'ABONO_SCHEMA_INCOMPATIBLE';
    throw error;
  }

  let metodoPagoId = Metodos_de_pago_id;
  if (metodoPagoId === undefined || metodoPagoId === null) {
    const [metodos] = await connection.query(
      `SELECT id FROM Metodos_de_pago WHERE LOWER(nombre) = LOWER(?) LIMIT 1`,
      [metodo_pago]
    );
    if (!metodos.length) {
      const error = new Error(`No existe el método de pago "${metodo_pago}" en Metodos_de_pago`);
      error.statusCode = 422;
      error.errorCode = 'METODO_PAGO_NO_ENCONTRADO';
      throw error;
    }
    metodoPagoId = metodos[0].id;
  }

  const fechaSql = fecha ? '?' : 'NOW()';
  const params = [
    codigo || `ABO-${Date.now().toString().slice(-6)}`,
    monto
  ];
  if (fecha) params.push(fecha);
  params.push(
    datosAbono.observaciones || null,
    Credito_id || null,
    metodoPagoId,
    id_pedido,
    id_cliente,
    soporte_url || null,
    estado,
    registrado_por,
    nota_credito || null
  );

  const [resultado] = await connection.query(
    `INSERT INTO Abonos (
      codigo, monto, fecha, observaciones, Credito_id, Metodos_de_pago_id,
      id_pedido, id_cliente, soporte_url, estado, registrado_por, nota_credito
    ) VALUES (?, ?, ${fechaSql}, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    params
  );
  return resultado.insertId;
}

/**
 * Obtener un abono por ID con detalles.
 */
async function obtenerAbonoPorId(idAbono, connection = pool, bloquear = false) {
  const lockClause = bloquear && connection !== pool ? ' FOR UPDATE' : '';
  const [abonos] = await connection.query(
    `SELECT a.*, p.codigo AS pedido_codigo, cl.primer_nombre AS cliente_nombre,
            cl.id_vendedor_asignado
     FROM Abonos a
     LEFT JOIN Pedidos p ON a.id_pedido = p.id
     LEFT JOIN Clientes cl ON a.id_cliente = cl.id
     WHERE a.id = ?${lockClause}`,
    [idAbono]
  );
  return abonos[0] || null;
}

/**
 * Listar abonos con paginación y filtros.
 */
async function listarAbonos({ page = 1, limit = 10, cliente, estado, q, vendedorId }) {
  const offset = (page - 1) * limit;
  let where = 'WHERE 1=1';
  const params = [];

  if (cliente) {
    where += ' AND a.id_cliente = ?';
    params.push(cliente);
  }
  if (vendedorId) {
    where += ' AND cl.id_vendedor_asignado = ?';
    params.push(vendedorId);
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
async function verificarAbono(idAbono, nuevoEstado, motivo, Usuario_id, connection = pool) {
  const [resultado] = await connection.query(
    `UPDATE Abonos SET estado = ?, observaciones = ? WHERE id = ? AND estado = 'pendiente'`,
    [nuevoEstado, motivo || null, idAbono]
  );
  return resultado.affectedRows > 0;
}

/**
 * Anular un abono.
 */
async function anularAbono(idAbono, motivo_anulacion, Usuario_id, connection = pool) {
  const [resultado] = await connection.query(
    `UPDATE Abonos SET estado = 'anulado', observaciones = ?
     WHERE id = ? AND estado IN ('pendiente', 'pagado')`,
    [motivo_anulacion || null, idAbono]
  );
  return resultado.affectedRows > 0;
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
async function obtenerSaldoPedido(idPedido, connection = pool, bloquear = false) {
  const lockClause = bloquear && connection !== pool ? ' FOR UPDATE' : '';
  const [rows] = await connection.query(
    `SELECT total, total_abonado, saldo, Clientes_id, metodo_pago
     FROM Pedidos WHERE id = ?${lockClause}`,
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
async function obtenerCreditoPorPedido(idPedido, connection = pool, bloquear = false) {
  const lockClause = bloquear && connection !== pool ? ' FOR UPDATE' : '';
  const [rows] = await connection.query(
    `SELECT c.id, c.saldo_pendiente FROM Credito c
     JOIN Pedidos p ON c.Clientes_id = p.Clientes_id
     WHERE p.id = ? AND c.estado_credito = 'habilitado'
     ORDER BY c.fecha_creacion DESC LIMIT 1${lockClause}`,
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
