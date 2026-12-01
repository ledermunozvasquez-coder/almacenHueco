/**
 * Repositorio de Categorías — Spec 004 (Categorías de productos)
 * Contiene solo consultas SQL parametrizadas con mysql2/promise.
 *
 * ESQUEMA FÍSICO vs MODELO LÓGICO:
 *   - Categoria(id, nombre, descripcion, fecha_creacion DATE, fecha_actualizacion DATE, estado TINYINT)
 *   - PENDIENTES DE MIGRACIÓN (ver CAMBIOS.md sección 004 y PLAN_MIGRACIONES_PROPUESTAS.md):
 *     * id_categoria_padre (jerarquía; tabla Categoria no tiene la columna)
 *     * created_at / updated_at (DATETIME; hoy son DATE)
 *     * estado como ENUM('activa','inactiva') (hoy es TINYINT)
 *   - HistorialCategoria: NO existe físicamente. Pendiente de CREATE TABLE.
 *   - Mapeo actual: id_categoria -> Categoria.id; nombre -> Categoria.nombre;
 *     created_at/updated_at -> fecha_creacion/fecha_actualizacion;
 *     estado -> Categoria.estado (1 = activa, 0 = inactiva).
 */

const { pool } = require('../../config/db');

function connOrPool(connection) {
  return connection || pool;
}

/**
 * Listar categorías paginadas, ordenadas alfabéticamente, con conteo de productos.
 */
async function listarCategorias({ page = 1, limit = 10, estado, q } = {}, connection) {
  const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
  let where = 'WHERE 1=1';
  const params = [];

  if (estado !== undefined && estado !== '') {
    where += ' AND c.estado = ?';
    params.push(estado === '1' || estado === 'true' || estado === 1 ? 1 : 0);
  }
  if (q) {
    where += ' AND (c.nombre LIKE ? OR c.descripcion LIKE ?)';
    params.push(`%${q}%`, `%${q}%`);
  }

  const [rows] = await connOrPool(connection).query(
    `SELECT c.id AS id_categoria, c.nombre, c.descripcion,
            NULL AS id_categoria_padre,
            c.fecha_creacion AS created_at, c.fecha_actualizacion AS updated_at,
            c.estado,
            (SELECT COUNT(*) FROM Producto p WHERE p.Categoria_id = c.id) AS numero_productos
     FROM Categoria c
     ${where}
     ORDER BY c.nombre
     LIMIT ? OFFSET ?`,
    [...params, parseInt(limit, 10), offset]
  );

  const [totalResult] = await connOrPool(connection).query(
    `SELECT COUNT(*) AS total FROM Categoria c ${where}`,
    params
  );

  return {
    data: rows,
    meta: { page: parseInt(page, 10), limit: parseInt(limit, 10), total: totalResult[0].total },
  };
}

/**
 * Obtener categoría por id con conteo de productos.
 */
async function obtenerCategoriaPorId(idCategoria, connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT c.id AS id_categoria, c.nombre, c.descripcion,
            NULL AS id_categoria_padre,
            c.fecha_creacion AS created_at, c.fecha_actualizacion AS updated_at,
            c.estado,
            (SELECT COUNT(*) FROM Producto p WHERE p.Categoria_id = c.id) AS numero_productos
     FROM Categoria c WHERE c.id = ?`,
    [idCategoria]
  );
  return rows[0] || null;
}

/**
 * Verificar nombre único (excluyendo id opcional).
 */
async function existeCategoriaConNombre(nombre, idCategoriaExcluir = null, connection) {
  let query = `SELECT id FROM Categoria WHERE nombre = ?`;
  const params = [nombre];
  if (idCategoriaExcluir) {
    query += ' AND id <> ?';
    params.push(idCategoriaExcluir);
  }
  const [rows] = await connOrPool(connection).query(query, params);
  return rows.length > 0;
}

/**
 * Verificar si la categoría tiene productos asociados (RN-05).
 */
async function contarProductosDeCategoria(idCategoria, connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT COUNT(*) AS total FROM Producto WHERE Categoria_id = ?`,
    [idCategoria]
  );
  return parseInt(rows[0].total, 10);
}

/**
 * Crear categoría. Devuelve el id generado.
 */
async function crearCategoria({ nombre, descripcion }, connection) {
  const [resultado] = await connOrPool(connection).query(
    `INSERT INTO Categoria (nombre, descripcion, fecha_creacion, fecha_actualizacion, estado)
     VALUES (?, ?, NOW(), NOW(), 1)`,
    [nombre, descripcion]
  );
  return resultado.insertId;
}

/**
 * Editar nombre y descripción de una categoría.
 */
async function editarCategoria(idCategoria, { nombre, descripcion }, connection) {
  const [resultado] = await connOrPool(connection).query(
    `UPDATE Categoria SET nombre = ?, descripcion = ?, fecha_actualizacion = NOW() WHERE id = ?`,
    [nombre, descripcion, idCategoria]
  );
  return resultado.affectedRows > 0;
}

/**
 * Cambiar estado de una categoría (RF-CAT-09).
 */
async function cambiarEstadoCategoria(idCategoria, estado, connection) {
  const [resultado] = await connOrPool(connection).query(
    `UPDATE Categoria SET estado = ?, fecha_actualizacion = NOW() WHERE id = ?`,
    [estado, idCategoria]
  );
  return resultado.affectedRows > 0;
}

/**
 * Eliminar categoría (RF-CAT-08: solo sin productos ni subcategorías).
 * Subcategorías pendiente de columna id_categoria_padre.
 */
async function eliminarCategoria(idCategoria, connection) {
  const [resultado] = await connOrPool(connection).query(
    `DELETE FROM Categoria WHERE id = ?`,
    [idCategoria]
  );
  return resultado.affectedRows > 0;
}

/**
 * --- Historial de versiones (HU-31) ---
 * Tabla HistorialCategoria NO existe físicamente. Pendiente de CREATE TABLE
 * (documentado en CAMBIOS.md sección 004).
 */

async function registrarHistorialCategoria({
  id_categoria, nombre_anterior, descripcion_anterior, id_usuario,
}, connection) {
  const [resultado] = await connOrPool(connection).query(
    `INSERT INTO HistorialCategoria (id_categoria, nombre_anterior, descripcion_anterior, id_usuario, fecha)
     VALUES (?, ?, ?, ?, NOW())`,
    [id_categoria, nombre_anterior, descripcion_anterior, id_usuario]
  );
  return resultado.insertId;
}

async function listarHistorialCategoria(idCategoria, connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT id AS id_historial, id_categoria, nombre_anterior, descripcion_anterior,
            id_usuario, fecha
     FROM HistorialCategoria WHERE id_categoria = ? ORDER BY fecha DESC`,
    [idCategoria]
  );
  return rows;
}

async function restaurarHistorialCategoria(idCategoria, idHistorial, idUsuario, connection) {
  const [categoriaActual] = await connOrPool(connection).query(
    `SELECT nombre, descripcion FROM Categoria WHERE id = ? FOR UPDATE`,
    [idCategoria]
  );
  if (!categoriaActual || categoriaActual.length === 0) return false;

  const [historial] = await connOrPool(connection).query(
    `SELECT nombre_anterior, descripcion_anterior FROM HistorialCategoria WHERE id_historial = ? AND id_categoria = ?`,
    [idHistorial, idCategoria]
  );
  if (!historial || historial.length === 0) return false;

  await registrarHistorialCategoria(
    {
      id_categoria: idCategoria,
      nombre_anterior: categoriaActual[0].nombre,
      descripcion_anterior: categoriaActual[0].descripcion,
      id_usuario: idUsuario,
    },
    connection
  );

  const [resultado] = await connOrPool(connection).query(
    `UPDATE Categoria SET nombre = ?, descripcion = ?, fecha_actualizacion = NOW() WHERE id = ?`,
    [historial[0].nombre_anterior, historial[0].descripcion_anterior, idCategoria]
  );
  return resultado.affectedRows > 0;
}

module.exports = {
  listarCategorias,
  obtenerCategoriaPorId,
  existeCategoriaConNombre,
  contarProductosDeCategoria,
  crearCategoria,
  editarCategoria,
  cambiarEstadoCategoria,
  eliminarCategoria,
  registrarHistorialCategoria,
  listarHistorialCategoria,
  restaurarHistorialCategoria,
};
