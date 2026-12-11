const { pool } = require('../config/base-datos');

const SELECT_CATEGORIAS = `
  SELECT c.id AS id_categoria,
         c.nombre,
         c.descripcion,
         c.fecha_creacion,
         c.fecha_actualizacion,
         c.estado,
         c.Categoria_padre_id AS id_categoria_padre,
         padre.nombre AS categoria_padre,
         COUNT(p.id) AS cantidad_productos
  FROM Categoria c
  LEFT JOIN Categoria padre ON padre.id = c.Categoria_padre_id
  LEFT JOIN Producto p ON p.Categoria_id = c.id`;

function construirFiltros({ estado, q }) {
  const condiciones = [];
  const parametros = [];

  if (estado !== undefined) {
    condiciones.push('c.estado = ?');
    parametros.push(estado);
  }
  if (q) {
    if (/^\d+$/.test(q)) {
      condiciones.push('(c.id = ? OR LOWER(c.nombre) LIKE LOWER(?))');
      parametros.push(Number(q), `%${q}%`);
    } else {
      condiciones.push('LOWER(c.nombre) LIKE LOWER(?)');
      parametros.push(`%${q}%`);
    }
  }

  return {
    where: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '',
    parametros,
  };
}

async function listar({ page, limit, estado, q }, connection = pool) {
  const filtros = construirFiltros({ estado, q });
  const offset = (page - 1) * limit;
  const [filas] = await connection.execute(
    `${SELECT_CATEGORIAS}
     ${filtros.where}
     GROUP BY c.id, c.nombre, c.descripcion, c.fecha_creacion, c.fecha_actualizacion, c.estado, c.Categoria_padre_id, padre.nombre
     ORDER BY c.nombre, c.id
     LIMIT ? OFFSET ?`,
    [...filtros.parametros, limit, offset]
  );
  const [conteo] = await connection.execute(
    `SELECT COUNT(*) AS total FROM Categoria c ${filtros.where}`,
    filtros.parametros
  );
  return {
    data: filas,
    meta: { page, limit, total: Number(conteo[0].total) },
  };
}

async function obtenerPorId(id, connection = pool) {
  const [categorias] = await connection.execute(
    `${SELECT_CATEGORIAS}
     WHERE c.id = ?
     GROUP BY c.id, c.nombre, c.descripcion, c.fecha_creacion, c.fecha_actualizacion, c.estado, c.Categoria_padre_id, padre.nombre`,
    [id]
  );
  if (!categorias.length) {
    return null;
  }

  const [productos] = await connection.execute(
    `SELECT id AS id_producto, nombre, estado
     FROM Producto
     WHERE Categoria_id = ?
     ORDER BY nombre, id`,
    [id]
  );
  return { ...categorias[0], productos };
}

async function existeNombre(nombre, excluirId, connection = pool) {
  const sql = excluirId
    ? 'SELECT id FROM Categoria WHERE LOWER(nombre) = LOWER(?) AND id <> ? LIMIT 1'
    : 'SELECT id FROM Categoria WHERE LOWER(nombre) = LOWER(?) LIMIT 1';
  const parametros = excluirId ? [nombre, excluirId] : [nombre];
  const [filas] = await connection.execute(sql, parametros);
  return filas.length > 0;
}

async function crear({ nombre, descripcion, id_categoria_padre }, connection = pool) {
  const [resultado] = await connection.execute(
    `INSERT INTO Categoria (nombre, descripcion, fecha_creacion, estado, Categoria_padre_id)
     VALUES (?, ?, CURRENT_DATE, 1, ?)`,
    [nombre, descripcion || null, id_categoria_padre || null]
  );
  return obtenerPorId(resultado.insertId, connection);
}

async function actualizarEstado(id, estado, connection = pool) {
  const actual = await obtenerPorId(id, connection);
  if (!actual) {
    return null;
  }
  await connection.execute(
    `UPDATE Categoria
     SET estado = ?, fecha_actualizacion = CURRENT_DATE
     WHERE id = ?`,
    [estado, id]
  );
  return obtenerPorId(id, connection);
}

async function contarProductos(id, connection = pool) {
  const [filas] = await connection.execute(
    'SELECT COUNT(*) AS total FROM Producto WHERE Categoria_id = ?',
    [id]
  );
  return Number(filas[0].total);
}

async function eliminar(id, connection = pool) {
  const [resultado] = await connection.execute(
    'DELETE FROM Categoria WHERE id = ?',
    [id]
  );
  return resultado.affectedRows > 0;
}

async function actualizar(id, { nombre, descripcion }, connection = pool) {
  const asignaciones = [];
  const valores = [];
  if (nombre !== undefined) {
    asignaciones.push('nombre = ?');
    valores.push(nombre);
  }
  if (descripcion !== undefined) {
    asignaciones.push('descripcion = ?');
    valores.push(descripcion);
  }
  if (asignaciones.length === 0) return obtenerPorId(id, connection);
  await connection.execute(
    `UPDATE Categoria SET ${asignaciones.join(', ')}, fecha_actualizacion = CURRENT_DATE WHERE id = ?`,
    [...valores, id]
  );
  return obtenerPorId(id, connection);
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

module.exports = {
  actualizar,
  ejecutarTransaccion,
  listar,
  obtenerPorId,
  existeNombre,
  crear,
  actualizarEstado,
  contarProductos,
  eliminar,
};
