/**
 * Repositorio de Compras — Spec 007 (Compras)
 * Contiene solo consultas SQL parametrizadas con mysql2/promise.
 *
 * ESQUEMA FÍSICO vs MODELO LÓGICO (ver backend/database/CAMBIOS.md sección 007):
 *   - Compras(id, codigo, valor_total, observaciones, fecha_creacion DATETIME,
 *     fecha_actualizacion DATETIME, Proveedores_id)
 *   - Detalle_Compra(id, cantidad, precio_unitario, precio_total, fecha_compra DATETIME,
 *     Compras_id, Producto_id) — existe físicamente.
 *   - PENDIENTES DE MIGRACIÓN (ver PLAN_MIGRACIONES_PROPUESTAS.md, sección 012/Compras):
 *     * Compras.metodo_pago, fecha_compra (DATE ≤ hoy), estado ('registrada'/'anulada'),
 *       motivo_anulacion, id_usuario, total.
 *   - El estado físico de compra ('registrada'/'anulada') no existe; la anulación queda
 *     bloqueada para evitar revertir inventario sin registrar su estado.
 *   - Mapeo: id_compra -> Compras.id; total -> Compras.valor_total;
 *     proveedor -> Compras.Proveedores_id; fecha_registro -> fecha_creacion.
 */

const { pool } = require('../../config/db');

function connOrPool(connection) {
  return connection || pool;
}

/**
 * Crear una compra con sus detalles dentro de una transacción.
 * Suma existencias (Inventario.cantidad) y recalcula precio_compra (costo promedio)
 * del producto en la misma transacción (RN-11).
 */
async function crearCompraConDetalles(datosCompra, connection) {
  const {
    id_proveedor, metodo_pago, fecha_compra, observaciones, total,
    id_usuario, detalles,
  } = datosCompra;

  const codigo = `COMP-${Date.now().toString().slice(-6)}`;
  const [resultado] = await connOrPool(connection).query(
    `INSERT INTO Compras (codigo, valor_total, observaciones, fecha_creacion, fecha_actualizacion, Proveedores_id)
     VALUES (?, ?, ?, NOW(), NOW(), ?)`,
    [codigo, total, observaciones || null, id_proveedor]
  );
  const idCompra = resultado.insertId;

  const ahora = new Date();
  for (const detalle of detalles) {
    await connOrPool(connection).query(
      `INSERT INTO Detalle_Compra (cantidad, precio_unitario, precio_total, fecha_compra, Compras_id, Producto_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [detalle.cantidad, detalle.costo_unitario, detalle.subtotal, ahora, idCompra, detalle.Producto_id]
    );

    // Sumar existencia física y recalcular costo promedio (precio_compra)
    const [inventario] = await connOrPool(connection).query(
      `SELECT i.cantidad AS cantidad_actual, i.id AS id_inventario
       FROM Inventario i WHERE i.Producto_id = ?`,
      [detalle.Producto_id]
    );
    const [producto] = await connOrPool(connection).query(
      `SELECT precio_compra AS costo_actual FROM Producto WHERE id = ?`,
      [detalle.Producto_id]
    );

    const cantidadActual = inventario[0] ? parseInt(inventario[0].cantidad_actual, 10) : 0;
    const costoActual = producto[0] ? parseFloat(producto[0].costo_actual) : 0;
    const cantidadNueva = parseInt(detalle.cantidad, 10);
    const costoUnitario = parseFloat(detalle.costo_unitario);

    const cantidadTotal = cantidadActual + cantidadNueva;
    const costoPromedio = cantidadTotal > 0
      ? Math.round(((costoActual * cantidadActual) + (costoUnitario * cantidadNueva)) / cantidadTotal * 100) / 100
      : costoUnitario;

    if (inventario[0]) {
      await connOrPool(connection).query(
        `UPDATE Inventario SET cantidad = ?, fecha_actualizacion = NOW() WHERE id = ?`,
        [cantidadTotal, inventario[0].id_inventario]
      );
    } else {
      await connOrPool(connection).query(
        `INSERT INTO Inventario (cantidad, stock_minimo, fecha_actualizacion, Producto_id)
         VALUES (?, 0, NOW(), ?)`,
        [cantidadNueva, detalle.Producto_id]
      );
    }

    await connOrPool(connection).query(
      `UPDATE Producto SET precio_compra = ?, fecha_actualizacion = NOW() WHERE id = ?`,
      [costoPromedio, detalle.Producto_id]
    );

    await connOrPool(connection).query(
      `INSERT INTO Movimiento_Inventario (tipo_movimiento, cantidad, motivo, fecha, Inventario_id, Usuario_id)
       VALUES ('compra', ?, ?, NOW(), ?, ?)`,
      [cantidadNueva, `Compra ${codigo}`, inventario[0] ? inventario[0].id_inventario : null, id_usuario]
    );
  }

  return idCompra;
}

/**
 * Listar compras con paginación, orden descendente por fecha.
 */
async function listarCompras({ page = 1, limit = 10, estado, q, proveedor, desde, hasta } = {}) {
  if (estado) {
    const err = new Error('No se puede filtrar el estado hasta que Compras.estado se persista en el esquema');
    err.statusCode = 501;
    err.errorCode = 'ESTADO_COMPRA_PENDIENTE_MIGRACION';
    throw err;
  }

  const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
  let where = 'WHERE 1=1';
  const params = [];

  if (proveedor) {
    where += ' AND c.Proveedores_id = ?';
    params.push(proveedor);
  }
  if (q) {
    where += ' AND (c.codigo LIKE ? OR pr.primer_nombre LIKE ?)';
    params.push(`%${q}%`, `%${q}%`);
  }
  if (desde) {
    where += ' AND c.fecha_creacion >= ?';
    params.push(desde);
  }
  if (hasta) {
    where += ' AND c.fecha_creacion <= ?';
    params.push(hasta);
  }
  const [rows] = await pool.query(
    `SELECT c.id AS id_compra, c.codigo, c.valor_total AS total, c.observaciones,
            c.fecha_creacion AS fecha_registro, c.fecha_actualizacion AS updated_at,
            c.Proveedores_id AS id_proveedor,
            pr.primer_nombre AS proveedor_nombre, pr.nit_proveedor AS nit,
            NULL AS estado, NULL AS motivo_anulacion, NULL AS metodo_pago, NULL AS id_usuario
     FROM Compras c
     JOIN Proveedores pr ON pr.id = c.Proveedores_id
     ${where}
     ORDER BY c.fecha_creacion DESC
     LIMIT ? OFFSET ?`,
    [...params, parseInt(limit, 10), offset]
  );

  const [totalResult] = await pool.query(
    `SELECT COUNT(*) AS total FROM Compras c ${where}`,
    params
  );

  return {
    data: rows,
    meta: { page: parseInt(page, 10), limit: parseInt(limit, 10), total: totalResult[0].total },
  };
}

/**
 * Obtener el detalle de una compra con sus productos.
 */
async function obtenerCompraPorId(idCompra) {
  const [compras] = await pool.query(
    `SELECT c.id AS id_compra, c.codigo, c.valor_total AS total, c.observaciones,
            c.fecha_creacion AS fecha_registro, c.fecha_actualizacion AS updated_at,
            c.Proveedores_id AS id_proveedor,
            pr.primer_nombre AS proveedor_nombre, pr.nit_proveedor AS nit,
            NULL AS estado, NULL AS motivo_anulacion, NULL AS metodo_pago, NULL AS id_usuario
     FROM Compras c
     JOIN Proveedores pr ON pr.id = c.Proveedores_id
     WHERE c.id = ?`,
    [idCompra]
  );
  if (compras.length === 0) return null;

  const [detalles] = await pool.query(
    `SELECT dc.id AS id_detalle, dc.cantidad, dc.precio_unitario AS costo_unitario,
            dc.precio_total AS subtotal, dc.fecha_compra,
            dc.Producto_id, p.nombre AS producto_nombre
     FROM Detalle_Compra dc
     JOIN Producto p ON p.id = dc.Producto_id
     WHERE dc.Compras_id = ?`,
    [idCompra]
  );

  return { ...compras[0], detalles };
}

/**
 * La actividad del proveedor no se puede validar hasta que exista estado físico.
 */
async function proveedorExiste(idProveedor) {
  const err = new Error('No se puede validar que el proveedor esté activo: falta la columna Proveedores.estado');
  err.statusCode = 501;
  err.errorCode = 'ESTADO_PROVEEDOR_PENDIENTE_MIGRACION';
  throw err;
}

/**
 * Bloquea la anulación mientras el estado no pueda persistirse en Compras.
 */
async function anularCompra(idCompra) {
  const compra = await obtenerCompraPorId(idCompra);
  if (!compra) {
    const err = new Error('Compra no encontrada');
    err.statusCode = 404;
    err.errorCode = 'COMPRA_NO_ENCONTRADA';
    throw err;
  }

  const err = new Error('No se puede anular una compra hasta que su estado y motivo se puedan persistir');
  err.statusCode = 501;
  err.errorCode = 'ANULACION_COMPRA_PENDIENTE_MIGRACION';
  throw err;
}

module.exports = {
  crearCompraConDetalles,
  listarCompras,
  obtenerCompraPorId,
  proveedorExiste,
  anularCompra,
};
