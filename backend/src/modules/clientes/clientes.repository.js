/**
 * Repositorio de Clientes — Spec 008 (Clientes)
 * Contiene solo consultas SQL parametrizadas con mysql2/promise.
 *
 * ESQUEMA FÍSICO vs MODELO LÓGICO (ver backend/database/CAMBIOS.md sección 008):
 *   - Clientes(id, tipo_documento, documento UNIQUE, primer_nombre, segundo_nombre,
 *     primer_apellido, segundo_apellido, telefono, correo, fecha_creacion DATE,
 *     fecha_actualizacion DATE, estado_cliente TINYINT, Tipo_Cliente_id)
 *   - Tipo_Cliente(id, nombre, descripcion, porcentaje) — 'Mayorista' / 'Al Detal'
 *   - PENDIENTES DE MIGRACIÓN (ver CAMBIOS.md y PLAN_MIGRACIONES_PROPUESTAS.md):
 *     * id_usuario (vínculo Usuario–Cliente, pendiente de decisión 003/008),
 *       nit (UNIQUE), razon_social (UNIQUE), ciudad, id_vendedor_asignado
 *       (V008_001 condicionada), acepta_tratamiento_datos, nombre_contacto, apellido.
 *   - Mapeo: id_cliente -> Clientes.id; tipo_cliente -> Tipo_Cliente.nombre;
 *     nombre_contacto -> primer_nombre; apellido -> segundo_apellido;
     * numero_documento -> documento; telefono -> telefono; correo -> correo;
 *     ciudad, direccion pendientes; estado -> estado_cliente (1 = activo);
 *     created_at/updated_at -> fecha_creacion/fecha_actualizacion.
 */

const { pool } = require('../../config/db');

function connOrPool(connection) {
  return connection || pool;
}

/**
 * Listar clientes paginados con filtros por tipo y estado.
 */
async function listarClientes({ page = 1, limit = 10, tipo, estado, q } = {}, connection) {
  const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
  let where = 'WHERE 1=1';
  const params = [];

  if (tipo) {
    where += ' AND tc.nombre = ?';
    params.push(tipo);
  }
  if (estado !== undefined && estado !== '') {
    where += ' AND c.estado_cliente = ?';
    params.push(estado === '1' || estado === 'true' || estado === 1 ? 1 : 0);
  }
  if (q) {
    where += ' AND (c.primer_nombre LIKE ? OR c.documento LIKE ? OR c.correo LIKE ?)';
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }

  const [rows] = await connOrPool(connection).query(
    `SELECT c.id AS id_cliente, NULL AS id_usuario, tc.nombre AS tipo_cliente,
            c.tipo_documento, c.documento AS numero_documento,
            c.primer_nombre AS nombre_contacto, c.segundo_apellido AS apellido,
            c.correo, c.telefono, NULL AS direccion, NULL AS ciudad,
            NULL AS nit, NULL AS razon_social, NULL AS id_vendedor_asignado,
            NULL AS acepta_tratamiento_datos,
            c.estado_cliente AS estado,
            c.fecha_creacion AS created_at, c.fecha_actualizacion AS updated_at
     FROM Clientes c
     JOIN Tipo_Cliente tc ON tc.id = c.Tipo_Cliente_id
     ${where}
     ORDER BY c.id
     LIMIT ? OFFSET ?`,
    [...params, parseInt(limit, 10), offset]
  );

  const [totalResult] = await connOrPool(connection).query(
    `SELECT COUNT(*) AS total FROM Clientes c JOIN Tipo_Cliente tc ON tc.id = c.Tipo_Cliente_id ${where}`,
    params
  );

  return {
    data: rows,
    meta: { page: parseInt(page, 10), limit: parseInt(limit, 10), total: totalResult[0].total },
  };
}

/**
 * Obtener cliente por id con su crédito y últimos pedidos.
 */
async function obtenerClientePorId(idCliente, connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT c.id AS id_cliente, NULL AS id_usuario, tc.nombre AS tipo_cliente,
            c.tipo_documento, c.documento AS numero_documento,
            c.primer_nombre AS nombre_contacto, c.segundo_apellido AS apellido,
            c.correo, c.telefono, NULL AS direccion, NULL AS ciudad,
            NULL AS nit, NULL AS razon_social, NULL AS id_vendedor_asignado,
            NULL AS acepta_tratamiento_datos,
            c.estado_cliente AS estado,
            c.fecha_creacion AS created_at, c.fecha_actualizacion AS updated_at
     FROM Clientes c
     JOIN Tipo_Cliente tc ON tc.id = c.Tipo_Cliente_id
     WHERE c.id = ?`,
    [idCliente]
  );
  if (rows.length === 0) return null;

  const [credito] = await connOrPool(connection).query(
    `SELECT id AS id_credito, cupo_maximo, saldo_pendiente, estado_credito,
            fecha_creacion, fecha_actualizacion
     FROM Credito WHERE Clientes_id = ? ORDER BY id DESC LIMIT 1`,
    [idCliente]
  );

  const [pedidos] = await connOrPool(connection).query(
    `SELECT id AS id_pedido, codigo, fecha_pedido, estado, fecha_vencimiento,
            total, saldo
     FROM Pedidos WHERE Clientes_id = ?
     ORDER BY fecha_creacion DESC LIMIT 5`,
    [idCliente]
  );

  return { ...rows[0], credito: credito[0] || null, pedidos };
}

/**
 * Verificar unicidad de documento (excluyendo id opcional).
 */
async function existeClienteConDocumento(documento, idClienteExcluir = null, connection) {
  let query = `SELECT id FROM Clientes WHERE documento = ?`;
  const params = [documento];
  if (idClienteExcluir) {
    query += ' AND id <> ?';
    params.push(idClienteExcluir);
  }
  const [rows] = await connOrPool(connection).query(query, params);
  return rows.length > 0;
}

/**
 * Verificar que el tipo de cliente exista ('Mayorista' / 'Al Detal').
 */
async function tipoClienteExiste(nombreTipo, connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT id FROM Tipo_Cliente WHERE nombre = ? LIMIT 1`,
    [nombreTipo]
  );
  return rows[0] || null;
}

/**
 * Contar pedidos de un cliente (RN-13: no eliminar cliente con pedidos).
 */
async function contarPedidosDeCliente(idCliente, connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT COUNT(*) AS total FROM Pedidos WHERE Clientes_id = ? LIMIT 1`,
    [idCliente]
  );
  return parseInt(rows[0].total, 10);
}

/**
 * Crear cliente. Devuelve el id generado.
 */
async function crearCliente(datos, connection) {
  const {
    tipo_documento, documento, nombre_contacto, apellido, telefono, correo,
    id_tipo_cliente, estado_cliente = 1,
  } = datos;
  const [resultado] = await connOrPool(connection).query(
    `INSERT INTO Clientes (
      tipo_documento, documento, primer_nombre, primer_apellido, telefono, correo,
      fecha_creacion, fecha_actualizacion, estado_cliente, Tipo_Cliente_id
    ) VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW(), ?, ?)`,
    [
      tipo_documento, documento, nombre_contacto, apellido, telefono, correo,
      estado_cliente, id_tipo_cliente,
    ]
  );
  return resultado.insertId;
}

/**
 * Editar cliente (RF-CLI-06).
 */
async function editarCliente(idCliente, datos, connection) {
  const campos = [];
  const valores = [];
  const mapeo = {
    telefono: 'telefono',
    correo: 'correo',
    direccion: 'direccion',
    nombre_contacto: 'primer_nombre',
    apellido: 'segundo_apellido',
  };
  for (const [campo, columna] of Object.entries(mapeo)) {
    if (datos[campo] !== undefined) {
      campos.push(`${columna} = ?`);
      valores.push(datos[campo]);
    }
  }
  if (campos.length === 0) return false;
  campos.push('fecha_actualizacion = NOW()');
  valores.push(idCliente);
  const [resultado] = await connOrPool(connection).query(
    `UPDATE Clientes SET ${campos.join(', ')} WHERE id = ?`,
    valores
  );
  return resultado.affectedRows > 0;
}

/**
 * Cambiar estado de cliente (RF-CLI-08).
 */
async function cambiarEstadoCliente(idCliente, estado, connection) {
  const [resultado] = await connOrPool(connection).query(
    `UPDATE Clientes SET estado_cliente = ?, fecha_actualizacion = NOW() WHERE id = ?`,
    [estado, idCliente]
  );
  return resultado.affectedRows > 0;
}

/**
 * Eliminar cliente (RF-CLI-07: solo sin pedidos).
 */
async function eliminarCliente(idCliente, connection) {
  const [resultado] = await connOrPool(connection).query(
    `DELETE FROM Clientes WHERE id = ?`,
    [idCliente]
  );
  return resultado.affectedRows > 0;
}

module.exports = {
  listarClientes,
  obtenerClientePorId,
  existeClienteConDocumento,
  tipoClienteExiste,
  contarPedidosDeCliente,
  crearCliente,
  editarCliente,
  cambiarEstadoCliente,
  eliminarCliente,
};
