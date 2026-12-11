const { pool } = require('../config/base-datos');

async function obtenerUsuarioPorCorreo(correo, connection = pool) {
  const [filas] = await connection.execute(
    `SELECT u.id AS id_usuario,
            u.tipo_documento,
            u.documento,
            u.primer_nombre,
            u.segundo_nombre,
            u.primer_apellido,
            u.segundo_apellido,
            u.estado,
            u.direccion,
            u.telefono AS celular,
            TRIM(u.correo) AS correo,
            u.contrasenia AS hash_contrasena,
            u.ROL_id AS id_rol,
            r.nombre AS rol
     FROM Usuario u
     INNER JOIN ROL r ON r.id = u.ROL_id
     WHERE LOWER(TRIM(u.correo)) = LOWER(?)
     LIMIT 1`,
    [correo]
  );
  return filas[0] || null;
}

async function actualizarHashContrasena(idUsuario, hash, connection = pool) {
  const [resultado] = await connection.execute(
    `UPDATE Usuario
     SET contrasenia = ?, fecha_actualizacion = CURRENT_DATE
     WHERE id = ?`,
    [hash, idUsuario]
  );
  return resultado.affectedRows > 0;
}

async function ejecutarTransaccion(operacion, baseDatos = pool) {
  const conexion = await baseDatos.getConnection();
  try {
    await conexion.beginTransaction();
    const resultado = await operacion(conexion);
    await conexion.commit();
    return resultado;
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

async function existeDocumento(documento, connection = pool) {
  const [filas] = await connection.execute(
    `SELECT 'usuario' AS origen FROM Usuario WHERE documento = ?
     UNION ALL
     SELECT 'cliente' AS origen FROM Clientes WHERE documento = ?
     LIMIT 1`,
    [documento, documento]
  );
  return filas.length > 0;
}

async function obtenerIdRol(nombre, connection = pool) {
  const [filas] = await connection.execute(
    'SELECT id FROM ROL WHERE nombre = ? LIMIT 1',
    [nombre]
  );
  return filas[0] ? Number(filas[0].id) : null;
}

async function obtenerIdTipoClienteDetal(connection = pool) {
  const [filas] = await connection.execute(
    "SELECT id FROM Tipo_Cliente WHERE LOWER(nombre) = LOWER('Al Detal') LIMIT 1",
    []
  );
  return filas[0] ? Number(filas[0].id) : null;
}

async function crearUsuarioCliente(datos, connection = pool) {
  const [resultado] = await connection.execute(
    `INSERT INTO Usuario (
       tipo_documento, documento, primer_nombre, primer_apellido, estado,
       direccion, telefono, correo, contrasenia, autorizacion_datos,
       fecha_autorizacion, fecha_creacion, fecha_actualizacion, ROL_id
     ) VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP, CURRENT_DATE, CURRENT_DATE, ?)`,
    [
      datos.tipo_documento,
      datos.documento,
      datos.nombre,
      datos.apellido,
      datos.direccion,
      datos.celular,
      datos.correo,
      datos.hash,
      datos.id_rol,
    ]
  );
  return Number(resultado.insertId);
}

async function crearClientePortal(datos, connection = pool) {
  const [resultado] = await connection.execute(
    `INSERT INTO Clientes (
       tipo_documento, documento, primer_nombre, primer_apellido, telefono, correo,
       direccion, ciudad, acepta_tratamiento_datos, fecha_autorizacion,
       fecha_creacion, fecha_actualizacion, estado_cliente, Tipo_Cliente_id, Usuario_id
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP, CURRENT_DATE, CURRENT_DATE, 1, ?, ?)`,
    [
      datos.tipo_documento,
      datos.documento,
      datos.nombre,
      datos.apellido,
      datos.celular,
      datos.correo,
      datos.direccion,
      datos.ciudad,
      datos.id_tipo_cliente,
      datos.id_usuario,
    ]
  );
  return Number(resultado.insertId);
}

async function guardarTokenRecuperacion({ idUsuario, tokenHash, minutos }, connection = pool) {
  await connection.execute(
    'UPDATE TokenRecuperacion SET usado = 1 WHERE Usuario_id = ? AND usado = 0',
    [idUsuario]
  );
  await connection.execute(
    `INSERT INTO TokenRecuperacion (Usuario_id, token_hash, expira_en)
     VALUES (?, ?, DATE_ADD(CURRENT_TIMESTAMP, INTERVAL ? MINUTE))`,
    [idUsuario, tokenHash, minutos]
  );
}

async function obtenerTokenVigente(tokenHash, connection = pool) {
  const [filas] = await connection.execute(
    `SELECT id, Usuario_id AS id_usuario
     FROM TokenRecuperacion
     WHERE token_hash = ? AND usado = 0 AND expira_en > CURRENT_TIMESTAMP
     LIMIT 1
     FOR UPDATE`,
    [tokenHash]
  );
  return filas[0] || null;
}

async function marcarTokenUsado(id, connection = pool) {
  await connection.execute('UPDATE TokenRecuperacion SET usado = 1 WHERE id = ?', [id]);
}

module.exports = {
  obtenerUsuarioPorCorreo,
  actualizarHashContrasena,
  ejecutarTransaccion,
  existeDocumento,
  obtenerIdRol,
  obtenerIdTipoClienteDetal,
  crearUsuarioCliente,
  crearClientePortal,
  guardarTokenRecuperacion,
  obtenerTokenVigente,
  marcarTokenUsado,
};
