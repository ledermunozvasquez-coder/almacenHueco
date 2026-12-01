/**
 * Repositorio de Usuarios — Spec 002 (Gestión de usuarios)
 * Contiene solo consultas SQL parametrizadas con mysql2/promise.
 *
 * ESQUEMA FÍSICO vs MODELO LÓGICO (leer backend/database/CAMBIOS.md):
 *   - Usuario(id, tipo_documento, documento, primer_nombre, segundo_nombre,
 *     primer_apellido, segundo_apellido, estado TINYINT, direccion, telefono,
 *     correo, contrasenia, autorizacion_datos, fecha_autorizacion,
 *     fecha_creacion DATE, fecha_actualizacion DATE, ROL_id)
 *   - Mapeo: id_usuario -> Usuario.id; nombre -> primer_nombre; apellido ->
 *     primer_apellido; ubicacion -> direccion; celular -> telefono;
 *     id_rol -> ROL_id; contrasena_hash -> contrasenia;
 *     estado -> Usuario.estado (1 = activo, 0 = inactivo);
 *     created_at -> fecha_creacion; updated_at -> fecha_actualizacion.
 *   - Todas las columnas usadas ya existen en el SQL oficial.
 */

const { pool } = require('../../config/db');

function connOrPool(connection) {
  return connection || pool;
}

/**
 * Listar usuarios con paginación, filtros por rol y estado, y búsqueda.
 */
async function listarUsuarios({ page = 1, limit = 10, rol, estado, q } = {}, connection) {
  const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
  let where = 'WHERE 1=1';
  const params = [];

  if (rol) {
    where += ' AND u.ROL_id = ?';
    params.push(rol);
  }
  if (estado !== undefined && estado !== '') {
    where += ' AND u.estado = ?';
    params.push(estado === '1' || estado === 'true' || estado === 1 ? 1 : 0);
  }
  if (q) {
    where += ' AND (u.documento LIKE ? OR u.primer_nombre LIKE ? OR u.correo LIKE ?)';
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }

  const [rows] = await connOrPool(connection).query(
    `SELECT u.id AS id_usuario, u.primer_nombre AS nombre, u.primer_apellido AS apellido,
            u.tipo_documento, u.documento, u.direccion AS ubicacion, u.correo,
            u.telefono AS celular, u.direccion, u.ROL_id AS id_rol,
            r.nombre AS rol, u.estado, u.fecha_creacion AS created_at,
            u.fecha_actualizacion AS updated_at
     FROM Usuario u
     LEFT JOIN ROL r ON r.id = u.ROL_id
     ${where}
     ORDER BY u.id
     LIMIT ? OFFSET ?`,
    [...params, parseInt(limit, 10), offset]
  );

  const [totalResult] = await connOrPool(connection).query(
    `SELECT COUNT(*) AS total FROM Usuario u ${where}`,
    params
  );

  return {
    data: rows,
    meta: { page: parseInt(page, 10), limit: parseInt(limit, 10), total: totalResult[0].total },
  };
}

async function listarUsuariosParaReporte({ rol, estado } = {}, connection) {
  let where = 'WHERE 1=1';
  const params = [];

  if (rol !== undefined && rol !== '') {
    where += ' AND u.ROL_id = ?';
    params.push(rol);
  }
  if (estado !== undefined && estado !== '') {
    where += ' AND u.estado = ?';
    params.push(estado === '1' || estado === 'true' || estado === 1 ? 1 : 0);
  }

  const [rows] = await connOrPool(connection).query(
    `SELECT u.id AS id_usuario, u.primer_nombre AS nombre, u.primer_apellido AS apellido,
            u.tipo_documento, u.documento, u.correo, u.telefono AS celular,
            u.ROL_id AS id_rol, r.nombre AS rol, u.estado,
            u.fecha_creacion AS created_at
     FROM Usuario u
     LEFT JOIN ROL r ON r.id = u.ROL_id
     ${where}
     ORDER BY u.id`,
    params
  );
  return rows;
}

/**
 * Obtener usuario por id sin exponer la contraseña.
 */
async function obtenerUsuarioPorId(idUsuario, connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT u.id AS id_usuario, u.primer_nombre AS nombre, u.primer_apellido AS apellido,
            u.tipo_documento, u.documento, u.direccion AS ubicacion, u.correo,
            u.telefono AS celular, u.direccion, u.ROL_id AS id_rol,
            r.nombre AS rol, u.estado, u.fecha_creacion AS created_at,
            u.fecha_actualizacion AS updated_at
     FROM Usuario u
     LEFT JOIN ROL r ON r.id = u.ROL_id
     WHERE u.id = ?`,
    [idUsuario]
  );
  return rows[0] || null;
}

/**
 * Obtener usuario por correo (para login). Incluye contraseña y rol.
 */
async function obtenerUsuarioPorCorreo(correo, connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT u.id AS id_usuario, u.primer_nombre AS nombre, u.primer_apellido AS apellido,
            u.tipo_documento, u.documento, u.direccion AS ubicacion, u.correo,
            u.telefono AS celular, u.direccion, u.ROL_id AS id_rol,
            r.nombre AS rol, u.contrasenia AS contrasena_hash, u.estado,
            u.fecha_creacion AS created_at, u.fecha_actualizacion AS updated_at
     FROM Usuario u
     LEFT JOIN ROL r ON r.id = u.ROL_id
     WHERE u.correo = ?`,
    [correo]
  );
  return rows[0] || null;
}

/**
 * Verificar unicidad de correo y documento (excluyendo id opcional).
 */
async function existeUsuarioConCorreo(correo, idUsuarioExcluir = null, connection) {
  let query = `SELECT id FROM Usuario WHERE correo = ?`;
  const params = [correo];
  if (idUsuarioExcluir) {
    query += ' AND id <> ?';
    params.push(idUsuarioExcluir);
  }
  const [rows] = await connOrPool(connection).query(query, params);
  return rows.length > 0;
}

async function existeUsuarioConDocumento(documento, idUsuarioExcluir = null, connection) {
  let query = `SELECT id FROM Usuario WHERE documento = ?`;
  const params = [documento];
  if (idUsuarioExcluir) {
    query += ' AND id <> ?';
    params.push(idUsuarioExcluir);
  }
  const [rows] = await connOrPool(connection).query(query, params);
  return rows.length > 0;
}

/**
 * Verificar que el rol exista.
 */
async function existeRol(idRol, connection) {
  const [rows] = await connOrPool(connection).query(`SELECT id FROM ROL WHERE id = ?`, [idRol]);
  return rows.length > 0;
}

/**
 * Contar dependencias del usuario para decidir eliminación.
 * Nota: Ventas.id_vendedor y Compras.id_usuario son columnas pendientes de
 * migración (V011_001, V007); por ahora solo se auditran los pedidos del usuario.
 */
async function contarDependenciasUsuario(idUsuario, connection) {
  const [[pedidos]] = await connOrPool(connection).query(
    `SELECT COUNT(*) AS total FROM Pedidos WHERE Usuario_id = ?`,
    [idUsuario]
  );
  return { pedidos: parseInt(pedidos.total, 10) };
}

/**
 * Crear un usuario. Devuelve el id generado.
 * La contraseña debe llegarse ya hasheada con bcrypt.
 */
async function crearUsuario({
  nombre, apellido, tipo_documento, documento, ubicacion, correo, celular,
  direccion, id_rol, contrasena_hash, estado = 1,
}, connection) {
  const [resultado] = await connOrPool(connection).query(
    `INSERT INTO Usuario (
      tipo_documento, documento, primer_nombre, primer_apellido, direccion,
      telefono, correo, contrasenia, estado, fecha_creacion,
      fecha_actualizacion, ROL_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW(), ?)`,
    [
      tipo_documento, documento, nombre, apellido, ubicacion,
      celular, correo, contrasena_hash, estado, id_rol,
    ]
  );
  return resultado.insertId;
}

/**
 * Editar un usuario (administrador puede editar todos los datos).
 */
async function editarUsuario(idUsuario, datos, connection) {
  const campos = [];
  const valores = [];
  const permisosEdicion = [
    'tipo_documento', 'documento', 'nombre', 'apellido', 'ubicacion',
    'correo', 'celular', 'direccion', 'id_rol', 'estado', 'contrasena_hash',
  ];
  for (const campo of permisosEdicion) {
    if (datos[campo] !== undefined) {
      let columna = campo;
      let valor = datos[campo];
      if (campo === 'nombre') { columna = 'primer_nombre'; }
      if (campo === 'apellido') { columna = 'primer_apellido'; }
      if (campo === 'ubicacion') { columna = 'direccion'; }
      if (campo === 'celular') { columna = 'telefono'; }
      if (campo === 'id_rol') { columna = 'ROL_id'; }
      if (campo === 'contrasena_hash') { columna = 'contrasenia'; }
      campos.push(`${columna} = ?`);
      valores.push(valor);
    }
  }
  if (campos.length === 0) return false;
  campos.push('fecha_actualizacion = NOW()');
  valores.push(idUsuario);
  const [resultado] = await connOrPool(connection).query(
    `UPDATE Usuario SET ${campos.join(', ')} WHERE id = ?`,
    valores
  );
  return resultado.affectedRows > 0;
}

/**
 * Cambiar el estado de un usuario (activo/inactivo).
 */
async function cambiarEstadoUsuario(idUsuario, estado, connection) {
  const [resultado] = await connOrPool(connection).query(
    `UPDATE Usuario SET estado = ?, fecha_actualizacion = NOW() WHERE id = ?`,
    [estado, idUsuario]
  );
  return resultado.affectedRows > 0;
}

/**
 * Eliminar un usuario (solo sin dependencias).
 */
async function eliminarUsuario(idUsuario, connection) {
  const [resultado] = await connOrPool(connection).query(`DELETE FROM Usuario WHERE id = ?`, [idUsuario]);
  return resultado.affectedRows > 0;
}

/**
 * Contar administradores activos (para impedir eliminar al único administrador).
 */
async function contarAdministradoresActivos(connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT COUNT(*) AS total FROM Usuario u
     JOIN ROL r ON r.id = u.ROL_id AND r.nombre = 'Administrador'
     WHERE u.estado = 1`
  );
  return parseInt(rows[0].total, 10);
}

module.exports = {
  listarUsuarios,
  listarUsuariosParaReporte,
  obtenerUsuarioPorId,
  obtenerUsuarioPorCorreo,
  existeUsuarioConCorreo,
  existeUsuarioConDocumento,
  existeRol,
  contarDependenciasUsuario,
  crearUsuario,
  editarUsuario,
  cambiarEstadoUsuario,
  eliminarUsuario,
  contarAdministradoresActivos,
};
