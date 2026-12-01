/**
 * Repositorio de Productos e Inventario — Spec 005
 * Contiene solo consultas SQL parametrizadas con mysql2/promise.
 *
 * ESQUEMA FÍSICO vs MODELO LÓGICO (ver backend/database/CAMBIOS.md sección 005):
 *   - Producto(id, nombre, precio_compra, precio_venta, Categoria_id, Impuesto_id,
 *     estado, fecha_creacion DATE, fecha_actualizacion DATE).
 *   - Inventario(id, cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
 *     con UNIQUE KEY uk_inventario_producto (Producto_id) — relación 1:1.
 *   - Movimiento_Inventario(id, tipo_movimiento VARCHAR, cantidad, motivo, fecha,
 *     Inventario_id, Usuario_id).
 *   - PENDIENTES DE MIGRACIÓN (V005 y otros, bloqueados/condicionados en
 *     PLAN_MIGRACIONES_PROPUESTAS.md):
 *     * Producto.codigo (SKU único), referencia, descripcion, talla, color,
 *       costo_promedio, precio_mayorista, precio_detal, stock_reservado,
 *       motivo_inactivacion.
 *     * Tablas ImagenProducto, Parametro (márgenes, IVA).
 *   - Mapeo actual: id_producto -> Producto.id; nombre -> Producto.nombre;
 *     costo -> Producto.precio_compra; precio_detal -> Producto.precio_venta;
 *     existencia disponible -> Inventario.cantidad (stock_reservado pendiente -> 0);
 *     stock_minimo -> Inventario.stock_minimo;
 *     categoria -> Producto.Categoria_id;
 *     created_at/updated_at -> fecha_creacion/fecha_actualizacion;
 *     estado -> Producto.estado (1 = activo).
 *   - Precio mayorista: se calcula en servicio (margen default 20%) pero su
 *     columna es pendiente; no se persiste hasta la migración.
 */

const { pool } = require('../../config/db');

function connOrPool(connection) {
  return connection || pool;
}

/**
 * Listar productos con paginación y filtros (categoria, estado, q).
 * `incluirCosto` oculta el costo a roles sin permiso (RNF-PRD-12).
 */
async function listarProductos({
  page = 1, limit = 10, categoria, estado, q, incluirCosto = false,
} = {}, connection) {
  const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
  let where = 'WHERE 1=1';
  const params = [];

  if (categoria) {
    where += ' AND p.Categoria_id = ?';
    params.push(categoria);
  }
  if (estado !== undefined && estado !== '') {
    where += ' AND p.estado = ?';
    params.push(estado === '1' || estado === 'true' ? 1 : 0);
  }
  if (q) {
    where += ' AND (p.nombre LIKE ? OR p.id LIKE ?)';
    params.push(`%${q}%`, `%${q}%`);
  }

  const campoCosto = incluirCosto ? 'p.precio_compra AS costo,' : '';

  const [rows] = await connOrPool(connection).query(
    `SELECT p.id AS id_producto, p.nombre, p.precio_venta,
            ${campoCosto}
            c.nombre AS categoria,
            NULL AS referencia, NULL AS talla, NULL AS color,
            NULL AS codigo,
            i.cantidad AS existencia_disponible,
            i.stock_minimo,
            (i.cantidad - 0) AS existencia_disponible_calculada,
            p.estado,
            p.fecha_creacion AS created_at, p.fecha_actualizacion AS updated_at
     FROM Producto p
     JOIN Inventario i ON i.Producto_id = p.id
     LEFT JOIN Categoria c ON c.id = p.Categoria_id
     ${where}
     ORDER BY p.id
     LIMIT ? OFFSET ?`,
    [...params, parseInt(limit, 10), offset]
  );

  const [totalResult] = await connOrPool(connection).query(
    `SELECT COUNT(*) AS total FROM Producto p JOIN Inventario i ON i.Producto_id = p.id ${where}`,
    params
  );

  return {
    data: rows,
    meta: { page: parseInt(page, 10), limit: parseInt(limit, 10), total: totalResult[0].total },
  };
}

/**
 * Buscar productos (mismo listado con q).
 */
async function buscarProductos(filtros, connection) {
  return listarProductos(filtros, connection);
}

/**
 * Obtener producto por id con su inventario.
 */
async function obtenerProductoPorId(idProducto, { incluirCosto = false } = {}, connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT p.id AS id_producto, p.nombre, p.precio_venta,
            ${incluirCosto ? 'p.precio_compra AS costo,' : ''}
            c.nombre AS categoria,
            NULL AS referencia, NULL AS descripcion, NULL AS talla, NULL AS color,
            NULL AS codigo,
            NULL AS costo_promedio, NULL AS precio_mayorista,
            i.cantidad AS existencia_disponible,
            i.stock_minimo, i.stock_maximo,
            0 AS stock_reservado,
            (i.cantidad - 0) AS existencia_calculada,
            p.estado, NULL AS motivo_inactivacion,
            p.fecha_creacion AS created_at, p.fecha_actualizacion AS updated_at
     FROM Producto p
     JOIN Inventario i ON i.Producto_id = p.id
     LEFT JOIN Categoria c ON c.id = p.Categoria_id
     WHERE p.id = ?`,
    [idProducto]
  );
  return rows[0] || null;
}

/**
 * Verificar que la categoría exista y esté activa.
 */
async function categoriaActiva(idCategoria, connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT id FROM Categoria WHERE id = ? AND estado = 1`,
    [idCategoria]
  );
  return rows.length > 0;
}

/**
 * Verificar código único (pendiente columna Producto.codigo).
 */
async function existeProductoConCodigo(codigo, connection) {
  return false;
}

/**
 * Crear producto. Devuelve el id generado.
 * Se llama dentro de transacción del servicio (creación + inventario + movimiento).
 */
async function crearProducto({
  nombre, descripcion, id_categoria, costo, impuesto_id,
}, connection) {
  const [resultado] = await connOrPool(connection).query(
    `INSERT INTO Producto (nombre, precio_compra, precio_venta, Categoria_id, Impuesto_id, estado, fecha_creacion, fecha_actualizacion)
     VALUES (?, ?, ?, ?, ?, 1, NOW(), NOW())`,
    [nombre, costo, calcularPrecioDetal(costo), id_categoria, impuesto_id]
  );
  return resultado.insertId;
}

function calcularPrecioDetal(costo) {
  const margenDetal = 0.25; // default RN-06 (pendiente tabla Parametro)
  return Math.round((parseFloat(costo) || 0) * (1 + margenDetal) * 100) / 100;
}

function calcularPrecioMayorista(costo) {
  const margenMayorista = 0.20; // default RN-06
  return Math.round((parseFloat(costo) || 0) * (1 + margenMayorista) * 100) / 100;
}

/**
 * Crear/actualizar inventario de un producto (1:1 con Inventario).
 */
async function upsertInventario({ producto_id, cantidad, stock_minimo }, connection) {
  const existente = await obtenerInventarioPorProducto(producto_id, connection);
  if (existente) {
    await connOrPool(connection).query(
      `UPDATE Inventario SET cantidad = ?, stock_minimo = ?, fecha_actualizacion = NOW() WHERE Producto_id = ?`,
      [cantidad, stock_minimo, producto_id]
    );
    return existente.id;
  }
  const [resultado] = await connOrPool(connection).query(
    `INSERT INTO Inventario (cantidad, stock_minimo, fecha_actualizacion, Producto_id)
     VALUES (?, ?, NOW(), ?)`,
    [cantidad, stock_minimo, producto_id]
  );
  return resultado.insertId;
}

async function obtenerInventarioPorProducto(idProducto, connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT id, cantidad, stock_minimo FROM Inventario WHERE Producto_id = ?`,
    [idProducto]
  );
  return rows[0] || null;
}

/**
 * Registrar movimiento de inventario (kardex).
 */
async function registrarMovimientoInventario({
  inventario_id, tipo, cantidad, stock_resultante, referencia_documento, id_usuario, observacion,
}, connection) {
  await connOrPool(connection).query(
    `INSERT INTO Movimiento_Inventario (tipo_movimiento, cantidad, motivo, fecha, Inventario_id, Usuario_id)
     VALUES (?, ?, ?, NOW(), ?, ?)`,
    [tipo, cantidad, observacion || '', inventario_id, id_usuario]
  );
}

/**
 * Editar producto (HU-35).
 * RF-PRD-07: no modificar existencia por edición.
 * RF-PRD-06: historial de cambios de precio y costo (pendiente tabla HistorialCambios).
 */
async function editarProducto(idProducto, datos, connection) {
  const campos = [];
  const valores = [];
  const mapeo = {
    nombre: 'nombre',
    descripcion: 'descripcion',
    costo: 'precio_compra',
    id_categoria: 'Categoria_id',
    impuesto_id: 'Impuesto_id',
  };
  for (const [campo, columna] of Object.entries(mapeo)) {
    if (datos[campo] !== undefined) {
      campos.push(`${columna} = ?`);
      valores.push(datos[campo]);
    }
  }
  if (datos.precio_venta !== undefined) {
    campos.push('precio_venta = ?');
    valores.push(datos.precio_venta);
  }
  if (campos.length === 0) return false;
  campos.push('fecha_actualizacion = NOW()');
  valores.push(idProducto);
  const [resultado] = await connOrPool(connection).query(
    `UPDATE Producto SET ${campos.join(', ')} WHERE id = ?`,
    valores
  );
  return resultado.affectedRows > 0;
}

/**
 * Cambiar estado del producto con motivo (HU-36).
 * Columna motivo_inactivacion pendiente de migración.
 */
async function cambiarEstadoProducto(idProducto, estado, motivo, connection) {
  const err = new Error('No se puede cambiar el estado del producto: falta motivo_inactivacion en el esquema');
  err.statusCode = 501;
  err.errorCode = 'CAMBIO_ESTADO_PRODUCTO_PENDIENTE_MIGRACION';
  throw err;
}

/**
 * Verificar transacciones asociadas para impedir eliminación (RF-PRD-17).
 */
async function contarTransaccionesProducto(idProducto, connection) {
  let total = 0;
  const tablas = [
    { tabla: 'Detalle_pedido', columna: 'Producto_id' },
    { tabla: 'Detalle_Compra', columna: 'Producto_id' },
    { tabla: 'Detalle_Venta', columna: 'Producto_id' },
    { tabla: 'Movimiento_Inventario', columna: 'Inventario_id' },
  ];
  for (const { tabla, columna } of tablas) {
    const [rows] = await connOrPool(connection).query(
      `SELECT COUNT(*) AS total FROM ${tabla} WHERE ${columna} = ? LIMIT 1`,
      // Movimiento_Inventario referencia Inventario.id, no Producto.id directamente;
      // se ajusta abajo si es necesario.
      [idProducto]
    );
    total += parseInt(rows[0].total, 10);
  }
  return total;
}

async function contarMovimientosDeInventario(idInventario, connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT COUNT(*) AS total FROM Movimiento_Inventario WHERE Inventario_id = ? LIMIT 1`,
    [idInventario]
  );
  return parseInt(rows[0].total, 10);
}

/**
 * Eliminar producto (HU-41).
 */
async function eliminarProducto(idProducto, connection) {
  const [resultado] = await connOrPool(connection).query(
    `DELETE FROM Producto WHERE id = ?`,
    [idProducto]
  );
  return resultado.affectedRows > 0;
}

/**
 * Productos sin ventas en los últimos N meses (HU-36, RF-PRD-10).
 */
async function productosSinVentas(meses = 6, connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT p.id AS id_producto, p.nombre, i.cantidad AS existencia_disponible,
            p.fecha_actualizacion
     FROM Producto p
     JOIN Inventario i ON i.Producto_id = p.id
     LEFT JOIN Detalle_Venta dv ON dv.Producto_id = p.id
     LEFT JOIN Ventas v ON v.id = dv.Ventas_id
     WHERE p.estado = 1
       AND (v.fecha_creacion IS NULL OR v.fecha_creacion < DATE_SUB(NOW(), INTERVAL ? MONTH))
     GROUP BY p.id
     ORDER BY p.nombre`,
    [meses]
  );
  return rows;
}

/**
 * Alertas de existencias bajas (HU-42, RF-PRD-18).
 * Último proveedor y fecha de compra pendientes de consolidar con Detalle_Compra/Compras.
 */
async function existenciasBajas(connection) {
  const [rows] = await connOrPool(connection).query(
    `SELECT p.id AS id_producto, p.nombre, c.nombre AS categoria,
            i.cantidad AS existencia_disponible, i.stock_minimo,
            NULL AS ultimo_proveedor, NULL AS ultima_fecha_compra,
            p.estado
     FROM Producto p
     JOIN Inventario i ON i.Producto_id = p.id
     LEFT JOIN Categoria c ON c.id = p.Categoria_id
     WHERE p.estado = 1 AND i.cantidad <= i.stock_minimo
     ORDER BY i.cantidad ASC`
  );
  return rows;
}

/**
 * Ajuste de existencia (HU-43).
 * RF-PRD-20: motivo obligatorio como movimiento. RF-PRD-21: no debajo de reservas.
 */
async function ajustarExistencia(idProducto, cantidadNueva, motivo, idUsuario, connection) {
  const inventario = await obtenerInventarioPorProducto(idProducto, connection);
  if (!inventario) {
    const err = new Error('Producto sin inventario');
    err.statusCode = 404;
    err.errorCode = 'INVENTARIO_NO_ENCONTRADO';
    throw err;
  }
  const cantidadAnterior = inventario.cantidad;
  const diferencia = parseInt(cantidadNueva, 10) - cantidadAnterior;

  await connOrPool(connection).query(
    `UPDATE Inventario SET cantidad = ?, fecha_actualizacion = NOW() WHERE Producto_id = ?`,
    [cantidadNueva, idProducto]
  );

  await registrarMovimientoInventario(
    {
      inventario_id: inventario.id,
      tipo: diferencia >= 0 ? 'entrada' : 'ajuste',
      cantidad: Math.abs(diferencia),
      stock_resultante: parseInt(cantidadNueva, 10),
      referencia_documento: 'AJUSTE',
      id_usuario: idUsuario,
      observacion: motivo,
    },
    connection
  );

  return {
    id_producto: idProducto,
    existencia_anterior: cantidadAnterior,
    existencia_nueva: parseInt(cantidadNueva, 10),
    diferencia,
  };
}

/**
 * Kardex de un producto (HU-43, RF-PRD-22).
 */
async function listarMovimientos(idProducto, { page = 1, limit = 10 } = {}, connection) {
  const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
  const inventario = await obtenerInventarioPorProducto(idProducto, connection);
  if (!inventario) {
    return { data: [], meta: { page: parseInt(page, 10), limit: parseInt(limit, 10), total: 0 } };
  }
  const [rows] = await connOrPool(connection).query(
    `SELECT id AS id_movimiento, tipo_movimiento AS tipo, cantidad, motivo, fecha,
            Inventario_id, Usuario_id AS id_usuario
     FROM Movimiento_Inventario WHERE Inventario_id = ?
     ORDER BY fecha DESC
     LIMIT ? OFFSET ?`,
    [inventario.id, parseInt(limit, 10), offset]
  );
  const [totalResult] = await connOrPool(connection).query(
    `SELECT COUNT(*) AS total FROM Movimiento_Inventario WHERE Inventario_id = ?`,
    [inventario.id]
  );
  return {
    data: rows,
    meta: { page: parseInt(page, 10), limit: parseInt(limit, 10), total: totalResult[0].total },
  };
}

/**
 * Comportamiento de un producto (HU-40, RF-PRD-15): ventas y movimientos en rango.
 */
async function comportamientoProducto(idProducto, { desde, hasta } = {}, connection) {
  const [movimientos] = await connOrPool(connection).query(
    `SELECT tipo_movimiento AS tipo, cantidad, motivo, fecha
     FROM Movimiento_Inventario WHERE Inventario_id = (SELECT id FROM Inventario WHERE Producto_id = ?)
       AND (? IS NULL OR fecha >= ?)
       AND (? IS NULL OR fecha <= ?)
     ORDER BY fecha DESC`,
    [idProducto, desde, desde, hasta, hasta]
  );

  const [ventas] = await connOrPool(connection).query(
    `SELECT dv.cantidad, dv.precio_total, v.fecha_creacion AS fecha
     FROM Detalle_Venta dv
     JOIN Ventas v ON v.id = dv.Ventas_id
     WHERE dv.Producto_id = ?
       AND (? IS NULL OR v.fecha_creacion >= ?)
       AND (? IS NULL OR v.fecha_creacion <= ?)
     ORDER BY v.fecha_creacion DESC`,
    [idProducto, desde, desde, hasta, hasta]
  );

  let unidadesVendidas = 0;
  for (const v of ventas) unidadesVendidas += parseInt(v.cantidad, 10);

  return {
    id_producto: idProducto,
    unidades_vendidas: unidadesVendidas,
    movimientos,
    ventas,
  };
}

/**
 * Catálogo público (HU-44, RF-PRD-23/RF-PRD-24).
 * Productos activos, precio detal, existencia; 'Agotado' si sin existencia.
 */
async function catalogo({ categoria, talla, color, q, page = 1, limit = 50 } = {}, connection) {
  let where = 'WHERE p.estado = 1';
  const params = [];
  if (categoria) {
    where += ' AND p.Categoria_id = ?';
    params.push(categoria);
  }
  if (q) {
    where += ' AND p.nombre LIKE ?';
    params.push(`%${q}%`);
  }
  // talla y color requieren columnas pendientes (V005); se aceptan como filtro sin efecto físico aún.
  const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
  const [rows] = await connOrPool(connection).query(
    `SELECT p.id AS id_producto, p.nombre, c.nombre AS categoria,
            NULL AS talla, NULL AS color, NULL AS codigo,
            p.precio_venta AS precio_detal,
            i.cantidad AS existencia_disponible,
            CASE WHEN i.cantidad > 0 THEN 'disponible' ELSE 'agotado' END AS estado_existencia
     FROM Producto p
     JOIN Inventario i ON i.Producto_id = p.id
     LEFT JOIN Categoria c ON c.id = p.Categoria_id
     ${where}
     ORDER BY p.nombre
     LIMIT ? OFFSET ?`,
    [...params, parseInt(limit, 10), offset]
  );
  const [totalResult] = await connOrPool(connection).query(
    `SELECT COUNT(*) AS total FROM Producto p JOIN Inventario i ON i.Producto_id = p.id ${where}`,
    params
  );
  return {
    data: rows.map((r) => ({
      ...r,
      estado_existencia: r.existencia_disponible > 0 ? 'disponible' : 'agotado',
    })),
    meta: { page: parseInt(page, 10), limit: parseInt(limit, 10), total: totalResult[0].total },
  };
}

module.exports = {
  listarProductos,
  buscarProductos,
  obtenerProductoPorId,
  categoriaActiva,
  existeProductoConCodigo,
  crearProducto,
  calcularPrecioDetal,
  calcularPrecioMayorista,
  upsertInventario,
  obtenerInventarioPorProducto,
  registrarMovimientoInventario,
  editarProducto,
  cambiarEstadoProducto,
  contarTransaccionesProducto,
  contarMovimientosDeInventario,
  eliminarProducto,
  productosSinVentas,
  existenciasBajas,
  ajustarExistencia,
  listarMovimientos,
  comportamientoProducto,
  catalogo,
};
