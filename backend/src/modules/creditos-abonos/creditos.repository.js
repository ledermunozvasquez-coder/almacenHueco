/**
 * Repositorio de Créditos
 * Contiene solo consultas SQL parametrizadas con mysql2/promise.
 */

const { pool } = require('../../config/db');

/**
 * Crear un crédito.
 */
async function crearCredito(datosCredito, connection = pool) {
  const {
    Clientes_id, cupo_maximo, cuotas, fecha_inicio, plazo_meses,
    condiciones, estado_credito = 'habilitado', id_otorgado_por,
    codigo, dia_pago, condiciones_texto
  } = datosCredito;
  const plazoMeses = plazo_meses !== undefined ? plazo_meses : cuotas;

  const [resultado] = await connection.query(
    `INSERT INTO Credito (
      codigo, cupo_maximo, cuotas, saldo_pendiente, fecha_creacion,
      fecha_actualizacion, estado_credito, Clientes_id, id_otorgado_por,
      dia_pago, fecha_inicio, condiciones
    ) VALUES (?, ?, ?, 0, NOW(), NOW(), ?, ?, ?, ?, ?, ?)`,
    [
      codigo || `CRE-${Date.now().toString().slice(-6)}`,
      cupo_maximo, plazoMeses, estado_credito, Clientes_id, id_otorgado_por,
      dia_pago, fecha_inicio, condiciones_texto || condiciones
    ]
  );
  return resultado.insertId;
}

/**
 * Obtener un crédito por ID con detalles.
 */
async function obtenerCreditoPorId(idCredito, connection = pool, bloquear = false) {
  const lockClause = bloquear && connection !== pool ? ' FOR UPDATE' : '';
  const [creditos] = await connection.query(
    `SELECT c.*, cl.primer_nombre AS cliente_nombre, cl.documento AS cliente_documento,
            cl.id_vendedor_asignado
     FROM Credito c
     JOIN Clientes cl ON c.Clientes_id = cl.id
     WHERE c.id = ?${lockClause}`,
    [idCredito]
  );
  return creditos[0] || null;
}

async function obtenerClienteParaCredito(idCliente, connection = pool, bloquear = false) {
  const lockClause = bloquear && connection !== pool ? ' FOR UPDATE' : '';
  const [rows] = await connection.query(
    `SELECT c.id, c.estado_cliente, tc.nombre AS tipo_cliente
     FROM Clientes c
     JOIN Tipo_Cliente tc ON tc.id = c.Tipo_Cliente_id
     WHERE c.id = ?${lockClause}`,
    [idCliente]
  );
  return rows[0] || null;
}

/**
 * Listar créditos con paginación, filtros y ordenamiento.
 */
async function listarCreditos({ page = 1, limit = 10, estado, sort, criterio, q, vendedorId, cliente }) {
  const offset = (page - 1) * limit;
  let where = 'WHERE 1=1';
  const params = [];

  if (estado) {
    where += ' AND c.estado_credito = ?';
    params.push(estado);
  }
  if (cliente) {
    where += ' AND c.Clientes_id = ?';
    params.push(cliente);
  }
  if (q) {
    if (criterio === 'codigo') {
      where += ' AND c.codigo LIKE ?';
      params.push(`%${q}%`);
    } else if (criterio === 'cliente') {
      where += ' AND cl.primer_nombre LIKE ?';
      params.push(`%${q}%`);
    } else if (criterio === 'fecha') {
      where += ' AND DATE(c.fecha_creacion) = ?';
      params.push(q);
    } else if (criterio === 'estado') {
      where += ' AND c.estado_credito = ?';
      params.push(q);
    } else if (criterio === 'cupo') {
      where += ' AND c.cupo_maximo = ?';
      params.push(q);
    } else {
      where += ' AND (c.codigo LIKE ? OR cl.primer_nombre LIKE ?)';
      params.push(`%${q}%`, `%${q}%`);
    }
  }
  if (vendedorId !== undefined && vendedorId !== null) {
    where += ' AND cl.id_vendedor_asignado = ?';
    params.push(vendedorId);
  }

  const orderBy = sort === 'fecha' ? 'c.fecha_creacion DESC'
    : sort === 'valor' ? 'c.cupo_maximo DESC'
    : sort === 'estado' ? 'c.estado_credito'
    : sort === 'cliente' ? 'cl.primer_nombre'
    : 'c.fecha_creacion DESC';

  const [rows] = await pool.query(
    `SELECT c.*, cl.primer_nombre AS cliente_nombre
     FROM Credito c
     JOIN Clientes cl ON c.Clientes_id = cl.id
     ${where}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`,
    [...params, parseInt(limit), parseInt(offset)]
  );

  const [totalResult] = await pool.query(
    `SELECT COUNT(*) AS total FROM Credito c JOIN Clientes cl ON c.Clientes_id = cl.id ${where}`,
    params
  );

  return {
    data: rows,
    meta: { page: parseInt(page), limit: parseInt(limit), total: totalResult[0].total }
  };
}

/**
 * Cambiar el estado de un crédito.
 */
async function cambiarEstadoCredito(idCredito, nuevoEstado, motivo, Usuario_id, connection = pool) {
  const [resultado] = await connection.query(
    `UPDATE Credito SET estado_credito = ?, motivo_anulacion = ?, fecha_actualizacion = NOW()
     WHERE id = ?`,
    [nuevoEstado, motivo || null, idCredito]
  );
  return resultado.affectedRows > 0;
}

/**
 * Anular un crédito.
 */
async function anularCredito(idCredito, motivo_anulacion, Usuario_id, connection = pool) {
  return cambiarEstadoCredito(idCredito, 'anulado', motivo_anulacion, Usuario_id, connection);
}

/**
 * Obtener créditos por vencer (día de pago próximo) con saldo.
 */
async function obtenerCreditosPorVencer(dias = 5) {
  const [rows] = await pool.query(
    `SELECT c.*, cl.primer_nombre AS cliente_nombre, cl.correo AS cliente_correo
     FROM Credito c
     JOIN Clientes cl ON c.Clientes_id = cl.id
     WHERE c.estado_credito = 'habilitado'
       AND c.saldo_pendiente > 0
       AND c.dia_pago IS NOT NULL
       AND CASE
         WHEN c.dia_pago < DAY(CURDATE())
           THEN DATE_ADD(DATE_ADD(LAST_DAY(CURDATE()), INTERVAL 1 DAY), INTERVAL (c.dia_pago - 1) DAY)
         ELSE DATE_ADD(DATE_SUB(CURDATE(), INTERVAL (DAY(CURDATE()) - 1) DAY), INTERVAL (c.dia_pago - 1) DAY)
       END BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL ? DAY)`,
    [dias]
  );
  return rows;
}

/**
 * Obtener el crédito activo (habilitado) de un cliente, si existe.
 * Usado para validar cupo disponible al crear pedidos a crédito (RF-PED-03).
 */
async function obtenerCreditoActivoPorCliente(idCliente, connection = pool, bloquear = false) {
  const lockClause = bloquear && connection !== pool ? ' FOR UPDATE' : '';
  const [rows] = await connection.query(
    `SELECT id, codigo, cupo_maximo, saldo_pendiente, estado_credito, Clientes_id
     FROM Credito
     WHERE Clientes_id = ? AND estado_credito = 'habilitado'
     ORDER BY fecha_creacion DESC
     LIMIT 1${lockClause}`,
    [idCliente]
  );
  return rows[0] || null;
}

/**
 * Obtener créditos vencidos con saldo (día de pago pasado).
 */
async function obtenerCreditosVencidos() {
  const [rows] = await pool.query(
    `SELECT c.*, cl.primer_nombre AS cliente_nombre, cl.correo AS cliente_correo
     FROM Credito c
     JOIN Clientes cl ON c.Clientes_id = cl.id
     WHERE c.estado_credito = 'habilitado'
       AND c.saldo_pendiente > 0
       AND c.dia_pago IS NOT NULL
       AND DATE_ADD(
         DATE_SUB(CURDATE(), INTERVAL (DAY(CURDATE()) - 1) DAY),
         INTERVAL (c.dia_pago - 1) DAY
       ) < CURDATE()`
  );
  return rows;
}

/**
 * Registrar recordatorio para un crédito.
 */
async function registrarRecordatorio(idCredito, Usuario_id, tipo = 'recordatorio') {
  // TODO: Integrar con módulo de notificaciones (pendiente TBD-02)
  const [resultado] = await pool.query(
    `UPDATE Credito SET fecha_actualizacion = NOW() WHERE id = ?`,
    [idCredito]
  );
  return resultado.affectedRows > 0;
}

module.exports = {
  crearCredito,
  obtenerClienteParaCredito,
  obtenerCreditoPorId,
  listarCreditos,
  cambiarEstadoCredito,
  anularCredito,
  obtenerCreditosPorVencer,
  obtenerCreditosVencidos,
  obtenerCreditoActivoPorCliente,
  registrarRecordatorio
};
