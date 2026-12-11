const { pool } = require('../config/base-datos');

const CAMPOS_COMPRA = `
  SELECT c.id AS id_compra,
         c.codigo,
         c.Proveedores_id AS id_proveedor,
         c.valor_total AS total,
         c.observaciones,
         c.fecha_creacion AS fecha_registro,
         c.fecha_actualizacion,
         c.estado,
         c.metodo_pago,
         c.fecha_compra,
         c.motivo_anulacion,
         p.nit_proveedor AS nit_proveedor,
         CONCAT_WS(' ', p.primer_nombre, p.segundo_nombre,
                   p.primer_apellido, p.segundo_apellido) AS proveedor
  FROM Compras c
  INNER JOIN Proveedores p ON p.id = c.Proveedores_id`;

function construirFiltros({ q, proveedor, desde, hasta, estado }) {
  const condiciones = [];
  const parametros = [];
  if (estado) {
    condiciones.push('c.estado = ?');
    parametros.push(estado);
  }

  if (q) {
    condiciones.push(`(
      LOWER(c.codigo) LIKE LOWER(?) OR
      CAST(c.valor_total AS CHAR) LIKE ? OR
      LOWER(p.nit_proveedor) LIKE LOWER(?) OR
      LOWER(p.primer_nombre) LIKE LOWER(?) OR
      LOWER(p.segundo_nombre) LIKE LOWER(?) OR
      LOWER(p.primer_apellido) LIKE LOWER(?) OR
      LOWER(p.segundo_apellido) LIKE LOWER(?)
    )`);
    parametros.push(...Array(7).fill(`%${q}%`));
  }
  if (proveedor) {
    if (/^\d+$/.test(proveedor)) {
      condiciones.push('(c.Proveedores_id = ? OR p.nit_proveedor = ?)');
      parametros.push(Number(proveedor), proveedor);
    } else {
      condiciones.push(`(
        LOWER(p.nit_proveedor) LIKE LOWER(?) OR
        LOWER(CONCAT_WS(' ', p.primer_nombre, p.segundo_nombre,
                        p.primer_apellido, p.segundo_apellido)) LIKE LOWER(?)
      )`);
      parametros.push(`%${proveedor}%`, `%${proveedor}%`);
    }
  }
  if (desde) {
    condiciones.push('c.fecha_creacion >= ?');
    parametros.push(desde);
  }
  if (hasta) {
    condiciones.push('c.fecha_creacion < DATE_ADD(?, INTERVAL 1 DAY)');
    parametros.push(hasta);
  }

  return {
    where: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '',
    parametros,
  };
}

async function listar({ page, limit, q, proveedor, desde, hasta, estado }, connection = pool) {
  const filtros = construirFiltros({ q, proveedor, desde, hasta, estado });
  const offset = (page - 1) * limit;
  const [filas] = await connection.execute(
    `${CAMPOS_COMPRA}
     ${filtros.where}
     ORDER BY c.fecha_creacion DESC, c.id DESC
     LIMIT ? OFFSET ?`,
    [...filtros.parametros, limit, offset]
  );
  const [conteo] = await connection.execute(
    `SELECT COUNT(*) AS total
     FROM Compras c
     INNER JOIN Proveedores p ON p.id = c.Proveedores_id
     ${filtros.where}`,
    filtros.parametros
  );
  return {
    data: filas,
    meta: { page, limit, total: Number(conteo[0].total) },
  };
}

async function obtenerPorId(id, connection = pool) {
  const [compras] = await connection.execute(
    `${CAMPOS_COMPRA} WHERE c.id = ? LIMIT 1`,
    [id]
  );
  if (compras.length === 0) {
    return null;
  }
  const [detalles] = await connection.execute(
    `SELECT dc.id AS id_detalle,
            dc.Producto_id AS id_producto,
            p.nombre AS producto,
            dc.cantidad,
            dc.precio_unitario AS costo_unitario,
            dc.precio_total AS subtotal,
            dc.fecha_compra
     FROM Detalle_Compra dc
     INNER JOIN Producto p ON p.id = dc.Producto_id
     WHERE dc.Compras_id = ?
     ORDER BY dc.id`,
    [id]
  );
  return { ...compras[0], detalles };
}

async function listarDelPeriodo({ desde, hasta }, connection = pool) {
  const [filas] = await connection.execute(
    `${CAMPOS_COMPRA}
     WHERE c.fecha_creacion >= ?
       AND c.fecha_creacion < ?
     ORDER BY c.fecha_creacion DESC, c.id DESC`,
    [desde, hasta]
  );
  return filas;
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

async function obtenerProveedor(idProveedor, connection = pool) {
  const [filas] = await connection.execute(
    'SELECT id, estado FROM Proveedores WHERE id = ? LIMIT 1',
    [idProveedor]
  );
  return filas[0] || null;
}

async function obtenerProductos(ids, connection = pool) {
  if (ids.length === 0) return [];
  const [filas] = await connection.execute(
    `SELECT id, nombre, estado FROM Producto WHERE id IN (${ids.map(() => '?').join(', ')})`,
    ids
  );
  return filas;
}

async function generarCodigo(connection = pool) {
  const [filas] = await connection.execute(
    "SELECT COALESCE(MAX(CAST(SUBSTRING(codigo, 6) AS UNSIGNED)), 0) + 1 AS siguiente FROM Compras WHERE codigo LIKE 'COMP-%'",
    []
  );
  return `COMP-${String(filas[0].siguiente).padStart(3, '0')}`;
}

async function crear(datos, connection = pool) {
  const [resultado] = await connection.execute(
    `INSERT INTO Compras (
       codigo, valor_total, observaciones, fecha_creacion, fecha_actualizacion,
       Proveedores_id, estado, metodo_pago, fecha_compra, Usuario_id
     ) VALUES (?, ?, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, ?, 'registrada', ?, ?, ?)`,
    [datos.codigo, datos.total, datos.id_proveedor, datos.metodo_pago, datos.fecha_compra, datos.id_usuario]
  );
  return Number(resultado.insertId);
}

async function crearDetalle(datos, connection = pool) {
  await connection.execute(
    `INSERT INTO Detalle_Compra (
       cantidad, precio_unitario, precio_total, fecha_compra, Compras_id, Producto_id
     ) VALUES (?, ?, ?, ?, ?, ?)`,
    [datos.cantidad, datos.costo_unitario, datos.subtotal, datos.fecha_compra, datos.id_compra, datos.id_producto]
  );
}

async function actualizarCostoProducto(idProducto, costo, connection = pool) {
  await connection.execute(
    'UPDATE Producto SET precio_compra = ?, fecha_actualizacion = CURRENT_DATE WHERE id = ?',
    [costo, idProducto]
  );
}

async function marcarAnulada({ id, motivo }, connection = pool) {
  const [resultado] = await connection.execute(
    `UPDATE Compras
     SET estado = 'anulada', motivo_anulacion = ?, fecha_actualizacion = CURRENT_TIMESTAMP
     WHERE id = ? AND estado = 'registrada'`,
    [motivo, id]
  );
  return resultado.affectedRows > 0;
}

module.exports = {
  ejecutarTransaccion,
  obtenerProveedor,
  obtenerProductos,
  generarCodigo,
  crear,
  crearDetalle,
  actualizarCostoProducto,
  marcarAnulada,
  listar,
  obtenerPorId,
  listarDelPeriodo,
};
