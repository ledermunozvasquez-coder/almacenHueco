const { pool } = require('../config/base-datos');

/**
 * Registro de auditoría compartido (tabla HistorialCambios, migración 003).
 */
async function registrar({
  tabla,
  idRegistro,
  accion,
  valoresAnteriores = null,
  valoresNuevos = null,
  idUsuario,
}, connection = pool) {
  const [resultado] = await connection.execute(
    `INSERT INTO HistorialCambios (
       tabla, id_registro, accion, valores_anteriores, valores_nuevos,
       Usuario_id, fecha
     ) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
    [
      tabla,
      idRegistro,
      accion,
      valoresAnteriores === null ? null : JSON.stringify(valoresAnteriores),
      valoresNuevos === null ? null : JSON.stringify(valoresNuevos),
      idUsuario,
    ]
  );
  return Number(resultado.insertId);
}

function parsearJson(valor) {
  if (valor === null || valor === undefined) return null;
  if (typeof valor === 'object') return valor;
  try {
    return JSON.parse(valor);
  } catch (error) {
    return null;
  }
}

async function listarPorRegistro({ tabla, idRegistro }, connection = pool) {
  const [filas] = await connection.execute(
    `SELECT h.id AS id_historial,
            h.accion,
            h.valores_anteriores,
            h.valores_nuevos,
            h.fecha,
            h.Usuario_id AS id_usuario,
            CONCAT_WS(' ', u.primer_nombre, u.primer_apellido) AS usuario
     FROM HistorialCambios h
     LEFT JOIN Usuario u ON u.id = h.Usuario_id
     WHERE h.tabla = ? AND h.id_registro = ?
     ORDER BY h.fecha DESC, h.id DESC`,
    [tabla, idRegistro]
  );
  return filas.map((fila) => ({
    ...fila,
    id_historial: Number(fila.id_historial),
    id_usuario: Number(fila.id_usuario),
    valores_anteriores: parsearJson(fila.valores_anteriores),
    valores_nuevos: parsearJson(fila.valores_nuevos),
  }));
}

async function obtener({ tabla, idRegistro, idHistorial }, connection = pool) {
  const filas = await listarPorRegistro({ tabla, idRegistro }, connection);
  return filas.find((fila) => fila.id_historial === Number(idHistorial)) || null;
}

module.exports = {
  registrar,
  listarPorRegistro,
  obtener,
};
