/**
 * Repositorio de Acceso — Spec 003 (Gestión de acceso)
 * Consultas SQL parametrizadas con mysql2/promise.
 *
 * ESQUEMA FÍSICO vs MODELO LÓGICO:
 *   - Usuario: columnas existentes (ver usuarios.repository.js).
 *   - TokenRecuperacion: NO existe físicamente. Es una tabla lógica de la Spec 003
 *     (id_token, id_usuario, token_hash, expira_en, usado). Pendiente de CREATE TABLE
 *     (documentado en CAMBIOS.md, sección 003). Mientras no exista, recuperación y
 *     restablecimiento de contraseña devuelven error controlado.
 */

const { pool } = require('../../config/db');

function connOrPool(connection) {
  return connection || pool;
}

/**
 * Crear un token de restablecimiento (pendiente tabla TokenRecuperacion).
 */
async function crearTokenRecuperacion({ id_usuario, token_hash, expira_en }, connection) {
  const [resultado] = await connOrPool(connection).query(
    `INSERT INTO TokenRecuperacion (id_usuario, token_hash, expira_en, usado)
     VALUES (?, ?, ?, 0)`,
    [id_usuario, token_hash, expira_en]
  );
  return resultado.insertId;
}

/**
 * Obtener un token de restablecimiento por su hash.
 */
async function obtenerTokenRecuperacion(tokenHash, connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT id_token, id_usuario, token_hash, expira_en, usado
     FROM TokenRecuperacion WHERE token_hash = ?`,
    [tokenHash]
  );
  return rows[0] || null;
}

/**
 * Marcar un token de restablecimiento como usado.
 */
async function marcarTokenRecuperacionUsado(idToken, connection) {
  await connOrPool(connection).query(
    `UPDATE TokenRecuperacion SET usado = 1 WHERE id_token = ?`,
    [idToken]
  );
}

/**
 * Actualizar la contraseña de un usuario.
 */
async function actualizarContrasenaUsuario(idUsuario, contrasenaHash, connection) {
  await connOrPool(connection).query(
    `UPDATE Usuario SET contrasenia = ?, fecha_actualizacion = NOW() WHERE id = ?`,
    [contrasenaHash, idUsuario]
  );
}

/**
 * Obtener rol por nombre (para registro de clientes: rol 'Cliente').
 */
async function obtenerRolPorNombre(nombre, connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT id FROM ROL WHERE nombre = ? LIMIT 1`,
    [nombre]
  );
  return rows[0] || null;
}

/**
 * Obtener tipo de cliente por nombre ('Mayorista' / 'Al Detal').
 */
async function obtenerTipoClientePorNombre(nombre, connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT id FROM Tipo_Cliente WHERE nombre = ? LIMIT 1`,
    [nombre]
  );
  return rows[0] || null;
}

/**
 * Crear un usuario cliente (registro público, HU-26).
 */
async function crearUsuarioCliente({
  tipo_documento, documento, nombre, apellido, ubicacion, correo, celular,
  direccion, id_rol, contrasena_hash,
}, connection) {
  const [resultado] = await connOrPool(connection).query(
    `INSERT INTO Usuario (
      tipo_documento, documento, primer_nombre, primer_apellido, direccion,
      telefono, correo, contrasenia, estado, fecha_creacion,
      fecha_actualizacion, ROL_id, autorizacion_datos, fecha_autorizacion
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, NOW(), NOW(), ?, 1, NOW())`,
    [tipo_documento, documento, nombre, apellido, ubicacion,
     celular, correo, contrasena_hash, id_rol]
  );
  return resultado.insertId;
}

/**
 * Crear la ficha de cliente asociada (registro público, HU-26).
 * Columnas tipo_cliente, nit, razon_social, ciudad, id_vendedor_asignado,
 * acepta_tratamiento_datos son PENDIENTES DE MIGRACIÓN (ver CAMBIOS.md 008).
 */
async function crearFichaCliente({
  id_cliente_usuario, tipo_documento, numero_documento, nombre_contacto, apellido,
  correo, telefono, direccion, ciudad, id_tipo_cliente, estado_cliente = 1,
}, connection) {
  const [resultado] = await connOrPool(connection).query(
    `INSERT INTO Clientes (
      tipo_documento, documento, primer_nombre, segundo_apellido, telefono,
      correo, fecha_creacion, fecha_actualizacion, estado_cliente, Tipo_Cliente_id
    ) VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW(), ?, ?)`,
    [tipo_documento, numero_documento, nombre_contacto, apellido, telefono,
     correo, estado_cliente, id_tipo_cliente]
  );
  return resultado.insertId;
}

module.exports = {
  crearTokenRecuperacion,
  obtenerTokenRecuperacion,
  marcarTokenRecuperacionUsado,
  actualizarContrasenaUsuario,
  obtenerRolPorNombre,
  obtenerTipoClientePorNombre,
  crearUsuarioCliente,
  crearFichaCliente,
};
