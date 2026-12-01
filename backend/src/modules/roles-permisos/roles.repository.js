/**
 * Repositorio de Roles — Spec 001 (Roles y permisos)
 * Contiene solo consultas SQL parametrizadas con mysql2/promise.
 * No contiene reglas de negocio.
 *
 * ESQUEMA FÍSICO vs MODELO LÓGICO (leer backend/database/CAMBIOS.md):
 *   - El SQL oficial define la tabla ROL con: id, nombre, fecha_creacion, fecha_actualizacion.
 *   - La spec 001 requiere además: descripcion, estado, id_usuario_creador,
 *     created_at/updated_at (DATETIME). Esas columnas son PENDIENTES DE MIGRACIÓN
 *     (propuesta V001_001, documentada en CAMBIOS.md y PLAN_MIGRACIONES_PROPUESTAS.md).
 *   - Mapeo actual (columnas existentes): id_rol -> ROL.id, nombre_rol -> ROL.nombre,
 *     created_at -> ROL.fecha_creacion, updated_at -> ROL.fecha_actualizacion.
 *   - ROLES_has_Permisos(ROL_id, Permisos_id) existe físicamente.
 *
 * Mientras no se apliquen las migraciones pendientes, los endpoints que requieren
 * columnas inexistentes fallan con error de base de datos (500) y quedan documentados
 * en plan.md de esta spec.
 */

const { pool } = require('../../config/db');

function connOrPool(connection) {
  return connection || pool;
}

/**
 * Listar roles con paginación y búsqueda.
 * Nota: filtro por `estado` queda disponible una vez exista la columna estado en ROL.
 */
async function listarRoles({ page = 1, limit = 10, q } = {}, connection) {
  const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
  let where = 'WHERE 1=1';
  const params = [];

  if (q) {
    where += ' AND nombre LIKE ?';
    params.push(`%${q}%`);
  }

  const [rows] = await connOrPool(connection).query(
    `SELECT id AS id_rol, nombre AS nombre_rol, NULL AS descripcion,
            'activo' AS estado, fecha_creacion AS created_at,
            fecha_actualizacion AS updated_at, NULL AS id_usuario_creador
     FROM ROL ${where}
     ORDER BY id
     LIMIT ? OFFSET ?`,
    [...params, parseInt(limit, 10), offset]
  );

  const [totalResult] = await connOrPool(connection).query(
    `SELECT COUNT(*) AS total FROM ROL ${where}`,
    params
  );

  return {
    data: rows,
    meta: { page: parseInt(page, 10), limit: parseInt(limit, 10), total: totalResult[0].total },
  };
}

/**
 * Buscar un rol por id con sus permisos asociados.
 */
async function obtenerRolPorId(idRol, connection) {
  const [roles] = await connOrPool(connection).query(
    `SELECT id AS id_rol, nombre AS nombre_rol, NULL AS descripcion,
            'activo' AS estado, fecha_creacion AS created_at,
            fecha_actualizacion AS updated_at, NULL AS id_usuario_creador
     FROM ROL WHERE id = ?`,
    [idRol]
  );
  if (roles.length === 0) return null;

  const [permisos] = await connOrPool(connection).query(
    `SELECT p.id AS id_permiso, p.nombre, NULL AS descripcion, 'activo' AS estado
     FROM Permisos p
     JOIN ROLES_has_Permisos rp ON rp.Permisos_id = p.id
     WHERE rp.ROL_id = ?`,
    [idRol]
  );

  return { ...roles[0], permisos };
}

/**
 * Verificar si ya existe un rol con ese nombre (excluyendo un id opcional).
 */
async function existeRolConNombre(nombre, idRolExcluir = null, connection) {
  let query = `SELECT id FROM ROL WHERE nombre = ?`;
  const params = [nombre];
  if (idRolExcluir) {
    query += ' AND id <> ?';
    params.push(idRolExcluir);
  }
  const [rows] = await connOrPool(connection).query(query, params);
  return rows.length > 0;
}

/**
 * Contar usuarios asociados a un rol (para decidir si se puede eliminar/inactivar).
 */
async function contarUsuariosDeRol(idRol, connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT COUNT(*) AS total FROM Usuario WHERE ROL_id = ?`,
    [idRol]
  );
  return parseInt(rows[0].total, 10);
}

/**
 * Crear un rol. Devuelve el id generado.
 * Las columnas descripcion, estado e id_usuario_creador requieren migración V001_001.
 */
async function crearRol({ nombre_rol, descripcion, id_usuario_creador }, connection) {
  const [resultado] = await connOrPool(connection).query(
    `INSERT INTO ROL (nombre, fecha_creacion, fecha_actualizacion) VALUES (?, NOW(), NOW())`,
    [nombre_rol]
  );
  return resultado.insertId;
}

/**
 * Editar nombre y descripción de un rol.
 * RF-ROL-04: impedir cambiar nombre si el rol tiene dependencias (usuarios asociados).
 */
async function editarRol(idRol, { nombre_rol, descripcion }, connection) {
  const [resultado] = await connOrPool(connection).query(
    `UPDATE ROL SET nombre = ?, fecha_actualizacion = NOW() WHERE id = ?`,
    [nombre_rol, idRol]
  );
  return resultado.affectedRows > 0;
}

/**
 * Cambiar el estado de un rol (activo/inactivo).
 * Columna `estado` pendiente de migración V001_001.
 */
async function cambiarEstadoRol(idRol, estado, connection) {
  const [resultado] = await connOrPool(connection).query(
    `UPDATE ROL SET estado = ?, fecha_actualizacion = NOW() WHERE id = ?`,
    [estado, idRol]
  );
  return resultado.affectedRows > 0;
}

/**
 * Eliminar un rol (solo si no tiene usuarios asociados).
 */
async function eliminarRol(idRol, connection) {
  const [resultado] = await connOrPool(connection).query(`DELETE FROM ROL WHERE id = ?`, [idRol]);
  return resultado.affectedRows > 0;
}

/**
 * Asociar permisos a un rol (reemplaza los existentes).
 */
async function asociarPermisosARol(idRol, idsPermisos, connection) {
  await connOrPool(connection).query(`DELETE FROM ROLES_has_Permisos WHERE ROL_id = ?`, [idRol]);
  if (idsPermisos && idsPermisos.length > 0) {
    const valores = idsPermisos.map((idPermiso) => [idRol, idPermiso]);
    await connOrPool(connection).query(
      `INSERT INTO ROLES_has_Permisos (ROL_id, Permisos_id) VALUES ?`,
      [valores]
    );
  }
}

/**
 * Obtener ids de permisos asociados a un rol.
 */
async function obtenerIdsPermisosDeRol(idRol, connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT Permisos_id AS id_permiso FROM ROLES_has_Permisos WHERE ROL_id = ?`,
    [idRol]
  );
  return rows.map((r) => r.id_permiso);
}

/**
 * Retirar un permiso de un rol.
 */
async function retirarPermisoDeRol(idRol, idPermiso, connection) {
  const [resultado] = await connOrPool(connection).query(
    `DELETE FROM ROLES_has_Permisos WHERE ROL_id = ? AND Permisos_id = ?`,
    [idRol, idPermiso]
  );
  return resultado.affectedRows > 0;
}

/**
 * Contar permisos asociados a un rol (para no dejar un rol sin permisos).
 */
async function contarPermisosDeRol(idRol, connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT COUNT(*) AS total FROM ROLES_has_Permisos WHERE ROL_id = ?`,
    [idRol]
  );
  return parseInt(rows[0].total, 10);
}

/**
 * Listar todos los permisos disponibles (catálogo).
 */
async function listarPermisos({ page = 1, limit = 10, q } = {}, connection) {
  const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
  let where = 'WHERE 1=1';
  const params = [];
  if (q) {
    where += ' AND nombre LIKE ?';
    params.push(`%${q}%`);
  }
  const [rows] = await connOrPool(connection).query(
    `SELECT id AS id_permiso, nombre, NULL AS descripcion, 'activo' AS estado,
            fecha_creacion AS created_at, fecha_actualizacion AS updated_at
     FROM Permisos ${where}
     ORDER BY id
     LIMIT ? OFFSET ?`,
    [...params, parseInt(limit, 10), offset]
  );
  const [totalResult] = await connOrPool(connection).query(
    `SELECT COUNT(*) AS total FROM Permisos ${where}`,
    params
  );
  return {
    data: rows,
    meta: { page: parseInt(page, 10), limit: parseInt(limit, 10), total: totalResult[0].total },
  };
}

/**
 * Obtener permiso por id.
 */
async function obtenerPermisoPorId(idPermiso, connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT id AS id_permiso, nombre, NULL AS descripcion, 'activo' AS estado
     FROM Permisos WHERE id = ?`,
    [idPermiso]
  );
  return rows[0] || null;
}

/**
 * Existe permiso por nombre (excluyendo id opcional).
 */
async function existePermisoConNombre(nombre, idPermisoExcluir = null, connection) {
  let query = `SELECT id FROM Permisos WHERE nombre = ?`;
  const params = [nombre];
  if (idPermisoExcluir) {
    query += ' AND id <> ?';
    params.push(idPermisoExcluir);
  }
  const [rows] = await connOrPool(connection).query(query, params);
  return rows.length > 0;
}

/**
 * Normaliza el nombre de un permiso a la clave usada por requirePermission
 * (minúsculas, espacios por guiones bajos).
 */
function normalizarClavePermiso(nombre) {
  return String(nombre)
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_-]/g, '');
}

module.exports = {
  listarRoles,
  obtenerRolPorId,
  existeRolConNombre,
  contarUsuariosDeRol,
  crearRol,
  editarRol,
  cambiarEstadoRol,
  eliminarRol,
  asociarPermisosARol,
  obtenerIdsPermisosDeRol,
  retirarPermisoDeRol,
  contarPermisosDeRol,
  listarPermisos,
  obtenerPermisoPorId,
  existePermisoConNombre,
  normalizarClavePermiso,
};
