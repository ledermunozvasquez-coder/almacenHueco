/**
 * Repositorio de Proveedores — Spec 006 (Proveedores)
 * Contiene solo consultas SQL parametrizadas con mysql2/promise.
 *
 * ESQUEMA FÍSICO vs MODELO LÓGICO (ver backend/database/CAMBIOS.md sección 006):
 *   - Proveedores(id, tipo_documento, documento UNIQUE, primer_nombre,
 *     segundo_nombre, primer_apellido, segundo_apellido, nit_proveedor UNIQUE,
 *     telefono, correo_electronico, fecha_creacion DATE, fecha_actualizacion DATE)
 *   - PENDIENTES DE MIGRACIÓN (ver CAMBIOS.md y PLAN_MIGRACIONES_PROPUESTAS.md):
 *     * ciudad, ubicacion, direccion, regimen, estado, categoria_productos,
 *       nombre_contacto, apellido_contacto, tipo_documento_contacto,
 *       documento_contacto (UNIQUE).
 *   - Mapeo actual: id_proveedor -> Proveedores.id; nit -> nit_proveedor;
 *     razon_social / nombre_contacto -> primer_nombre (pendiente columnas propias);
 *     correo -> correo_electronico; telefono -> telefono;
 *     created_at/updated_at -> fecha_creacion/fecha_actualizacion.
 *   - `estado` del proveedor pendiente de migración; se asume activo mientras no exista.
 */

const { pool } = require('../../config/db');

function connOrPool(connection) {
  return connection || pool;
}

/**
 * Listar proveedores paginados. Filtro por estado pendiente de columna física.
 */
async function listarProveedores({ page = 1, limit = 10, estado, q } = {}, connection) {
  const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
  let where = 'WHERE 1=1';
  const params = [];

  if (estado !== undefined && estado !== '') {
    const err = new Error('El filtro por estado requiere la columna estado, pendiente de migración');
    err.statusCode = 501;
    err.errorCode = 'ESTADO_PROVEEDOR_PENDIENTE_MIGRACION';
    throw err;
  }
  if (q) {
    where += ` AND (
      LOWER(nit_proveedor) LIKE LOWER(?) OR LOWER(telefono) LIKE LOWER(?) OR
      LOWER(correo_electronico) LIKE LOWER(?) OR LOWER(documento) LIKE LOWER(?) OR
      LOWER(primer_nombre) LIKE LOWER(?) OR LOWER(primer_apellido) LIKE LOWER(?)
    )`;
    params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
  }

  const [rows] = await connOrPool(connection).query(
    `SELECT id AS id_proveedor, tipo_documento, documento, primer_nombre AS nombre_contacto,
            segundo_nombre, primer_apellido AS apellido_contacto, segundo_apellido,
            nit_proveedor AS nit, NULL AS razon_social, NULL AS ciudad, NULL AS direccion,
            NULL AS regimen, telefono, correo_electronico AS correo, NULL AS categoria_productos,
            NULL AS ubicacion, NULL AS estado,
            fecha_creacion AS created_at, fecha_actualizacion AS updated_at
     FROM Proveedores ${where}
     ORDER BY id
     LIMIT ? OFFSET ?`,
    [...params, parseInt(limit, 10), offset]
  );

  const [totalResult] = await connOrPool(connection).query(
    `SELECT COUNT(*) AS total FROM Proveedores ${where}`,
    params
  );

  return {
    data: rows,
    meta: { page: parseInt(page, 10), limit: parseInt(limit, 10), total: totalResult[0].total },
  };
}

/**
 * Obtener proveedor por id con sus últimas compras.
 */
async function obtenerProveedorPorId(idProveedor, connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT id AS id_proveedor, tipo_documento, documento, primer_nombre AS nombre_contacto,
            segundo_nombre, primer_apellido AS apellido_contacto, segundo_apellido,
            nit_proveedor AS nit, NULL AS razon_social, NULL AS ciudad, NULL AS direccion,
            NULL AS regimen, telefono, correo_electronico AS correo,
            NULL AS categoria_productos, NULL AS ubicacion, NULL AS estado,
            fecha_creacion AS created_at, fecha_actualizacion AS updated_at
     FROM Proveedores WHERE id = ?`,
    [idProveedor]
  );
  if (rows.length === 0) return null;

  const [compras] = await connOrPool(connection).query(
    `SELECT c.id AS id_compra, c.codigo, c.valor_total AS total,
            c.fecha_creacion AS fecha_compra, c.observaciones
     FROM Compras c WHERE c.Proveedores_id = ?
     ORDER BY c.fecha_creacion DESC LIMIT 5`,
    [idProveedor]
  );

  return { ...rows[0], ultimas_compras: compras };
}

/**
 * Verificar unicidad de NIT y documento (excluyendo id opcional).
 */
async function existeProveedorConNit(nit, idProveedorExcluir = null, connection) {
  if (!nit) return false;
  let query = `SELECT id FROM Proveedores WHERE nit_proveedor = ?`;
  const params = [nit];
  if (idProveedorExcluir) {
    query += ' AND id <> ?';
    params.push(idProveedorExcluir);
  }
  const [rows] = await connOrPool(connection).query(query, params);
  return rows.length > 0;
}

async function existeProveedorConDocumento(documento, idProveedorExcluir = null, connection) {
  let query = `SELECT id FROM Proveedores WHERE documento = ?`;
  const params = [documento];
  if (idProveedorExcluir) {
    query += ' AND id <> ?';
    params.push(idProveedorExcluir);
  }
  const [rows] = await connOrPool(connection).query(query, params);
  return rows.length > 0;
}

/**
 * Verificar si el proveedor tiene compras asociadas (RN-09, RN-10).
 */
async function contarComprasDeProveedor(idProveedor, connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT COUNT(*) AS total FROM Compras WHERE Proveedores_id = ? LIMIT 1`,
    [idProveedor]
  );
  return parseInt(rows[0].total, 10);
}

/**
 * Crear proveedor. Devuelve el id generado.
 * Columnas ciudad, direccion, regimen, estado, contacto pendientes de migración.
 */
async function crearProveedor(datos, connection) {
  const {
    tipo_documento, documento, nombre_contacto, apellido_contacto, nit,
    telefono, correo, razon_social,
  } = datos;
  const [resultado] = await connOrPool(connection).query(
    `INSERT INTO Proveedores (
      tipo_documento, documento, primer_nombre, segundo_apellido, nit_proveedor, telefono,
      correo_electronico, fecha_creacion, fecha_actualizacion
    ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
    [
      tipo_documento, documento, nombre_contacto || null, apellido_contacto || null,
      nit, telefono, correo || null,
    ]
  );
  return resultado.insertId;
}

/**
 * Editar proveedor (RF-PRO-05: no cambiar NIT ni razón social si tiene compras;
 * solo proveedor activo).
 */
async function editarProveedor(idProveedor, datos, connection) {
  const campos = [];
  const valores = [];
  const mapeo = {
    telefono: 'telefono',
    correo: 'correo_electronico',
    nombre_contacto: 'primer_nombre',
    apellido_contacto: 'segundo_apellido',
  };
  for (const [campo, columna] of Object.entries(mapeo)) {
    if (datos[campo] !== undefined) {
      campos.push(`${columna} = ?`);
      valores.push(datos[campo]);
    }
  }
  if (campos.length === 0) return false;
  campos.push('fecha_actualizacion = NOW()');
  valores.push(idProveedor);
  const [resultado] = await connOrPool(connection).query(
    `UPDATE Proveedores SET ${campos.join(', ')} WHERE id = ?`,
    valores
  );
  return resultado.affectedRows > 0;
}

/**
 * Cambiar estado de proveedor (pendiente columna estado).
 */
async function cambiarEstadoProveedor(idProveedor, estado, connection) {
  const err = new Error('Cambiar el estado del proveedor requiere la columna estado, pendiente de migración');
  err.statusCode = 501;
  err.errorCode = 'ESTADO_PROVEEDOR_PENDIENTE_MIGRACION';
  throw err;
}

/**
 * Eliminar proveedor (RF-PRO-07: solo sin compras).
 */
async function eliminarProveedor(idProveedor, connection) {
  const [resultado] = await connOrPool(connection).query(
    `DELETE FROM Proveedores WHERE id = ?`,
    [idProveedor]
  );
  return resultado.affectedRows > 0;
}

module.exports = {
  listarProveedores,
  obtenerProveedorPorId,
  existeProveedorConNit,
  existeProveedorConDocumento,
  contarComprasDeProveedor,
  crearProveedor,
  editarProveedor,
  cambiarEstadoProveedor,
  eliminarProveedor,
};
