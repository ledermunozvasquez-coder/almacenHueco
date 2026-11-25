/**
 * Repositorio de Créditos
 * Contiene solo consultas SQL parametrizadas con mysql2/promise.
 */

const { pool } = require('../../config/db');

/**
 * Crear un crédito.
 */
async function crearCredito(datosCredito) {
  const {
    Clientes_id, cupo_maximo, cuotas, fecha_inicio, plazo_meses,
    condiciones, estado_credito = 'habilitado', id_otorgado_por,
    codigo, dia_pago, condiciones_texto, tasa_interes_mora
  } = datosCredito;

  const [resultado] = await pool.query(
    `INSERT INTO Credito (
      codigo, cupo_maximo, cuotas, saldo_pendiente, fecha_creacion,
      fecha_actualizacion, estado_credito, Clientes_id, id_otorgado_por,
      dia_pago, fecha_inicio, condiciones, tasa_interes_mora
    ) VALUES (?, ?, ?, 0, NOW(), NOW(), ?, ?, ?, ?, ?, ?, ?)`,
    [
      codigo || `CRE-${Date.now().toString().slice(-6)}`,
      cupo_maximo, cuotas, estado_credito, Clientes_id, id_otorgado_por,
      dia_pago, fecha_inicio, condiciones_texto || condiciones, tasa_interes_mora || 0
    ]
  );
  return resultado.insertId;
}

/**
 * Obtener un crédito por ID con detalles.
 */
async function obtenerCreditoPorId(idCredito) {
  const [creditos] = await pool.query(
    `SELECT c.*, cl.primer_nombre AS cliente_nombre, cl.documento AS cliente_documento
     FROM Credito c
     JOIN Clientes cl ON c.Clientes_id = cl.id
     WHERE c.id = ?`,
    [idCredito]
  );
  return creditos[0] || null;
}

/**
 * Listar créditos con paginación, filtros y ordenamiento.
 */
async function listarCreditos({ page = 1, limit = 10, estado, sort, criterio, q, vendedorId }) {
  const offset = (page - 1) * limit;
  let where = 'WHERE 1=1';
  const params = [];

  if (estado) {
    where += ' AND c.estado_credito = ?';
    params.push(estado);
  }
  if (q) {
    where += ' AND (c.codigo LIKE ? OR cl.primer_nombre LIKE ?)';
    params.push(`%${q}%`, `%${q}%`);
  }
  if (criterio === 'cliente' && q) {
    where += ' AND cl.primer_nombre LIKE ?';
    params.push(`%${q}%`);
  }
  if (vendedorId) {
    where += ' AND cl.id_vendedor_asignado = ?';
    params.push(vendedorId);
  }

  const orderBy = sort === 'fecha' ? 'c.fecha_creacion DESC'
    : sort === 'valor' ? 'c.cupo_maximo DESC'
    : sort === 'estado' ? 'c.estado_credito'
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
async function cambiarEstadoCredito(idCredito, nuevoEstado, motivo, Usuario_id) {
  const [resultado] = await pool.query(
    `UPDATE Credito SET estado_credito = ?, motivo_anulacion = ?, fecha_actualizacion = NOW()
     WHERE id = ?`,
    [nuevoEstado, motivo || null, idCredito]
  );
  return resultado.affectedRows > 0;
}

/**
 * Anular un crédito.
 */
async function anularCredito(idCredito, motivo_anulacion, Usuario_id) {
  return cambiarEstadoCredito(idCredito, 'anulado', motivo_anulacion, Usuario_id);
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
       AND DAY(LAST_DAY(CONCAT(YEAR(CURDATE()), '-', MONTH(CURDATE()), '-', c.dia_pago)))
           BETWEEN DAY(CURDATE()) AND DAY(CURDATE()) + ?
       AND c.dia_pago >= DAY(CURDATE())
       AND c.dia_pago <= DAY(CURDATE()) + ?`,
    [dias, dias]
  );
  return rows;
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
       AND c.dia_pago < DAY(CURDATE())`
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
  obtenerCreditoPorId,
  listarCreditos,
  cambiarEstadoCredito,
  anularCredito,
  obtenerCreditosPorVencer,
  obtenerCreditosVencidos,
  registrarRecordatorio
};
