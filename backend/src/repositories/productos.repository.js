const { pool } = require('../config/base-datos');

const SELECT_PRODUCTOS = `
  SELECT p.id AS id_producto,
         p.codigo,
         p.referencia,
         p.nombre,
         p.descripcion,
         p.talla,
         p.color,
         p.motivo_inactivacion,
         p.stock_reservado,
         p.Impuesto_id AS id_impuesto,
         p.Categoria_id AS id_categoria,
         c.nombre AS categoria,
         p.precio_venta,
         p.estado,
         i.cantidad AS existencia_fisica,
         i.stock_minimo
  FROM Producto p
  INNER JOIN Categoria c ON c.id = p.Categoria_id
  LEFT JOIN Inventario i ON i.Producto_id = p.id`;

// El catálogo muestra la primera imagen de cada producto.
const SELECT_CATALOGO = SELECT_PRODUCTOS.replace(
  'SELECT ',
  `SELECT (SELECT img.url FROM ImagenProducto img
          WHERE img.Producto_id = p.id ORDER BY img.orden, img.id LIMIT 1) AS imagen,
         `
);

function construirFiltros({ categoria, estado, q, talla, color }, alias = 'p') {
  const condiciones = [];
  const parametros = [];
  if (talla) {
    condiciones.push(`LOWER(${alias}.talla) = LOWER(?)`);
    parametros.push(talla);
  }
  if (color) {
    condiciones.push(`LOWER(${alias}.color) LIKE LOWER(?)`);
    parametros.push(`%${color}%`);
  }
  if (categoria !== undefined) {
    condiciones.push(`${alias}.Categoria_id = ?`);
    parametros.push(categoria);
  }
  if (estado !== undefined) {
    condiciones.push(`${alias}.estado = ?`);
    parametros.push(estado);
  }
  if (q) {
    if (/^\d+$/.test(q)) {
      condiciones.push(`(${alias}.id = ? OR LOWER(${alias}.nombre) LIKE LOWER(?) OR LOWER(${alias}.codigo) LIKE LOWER(?))`);
      parametros.push(Number(q), `%${q}%`, `%${q}%`);
    } else {
      condiciones.push(`(LOWER(${alias}.nombre) LIKE LOWER(?) OR LOWER(${alias}.codigo) LIKE LOWER(?) OR LOWER(${alias}.referencia) LIKE LOWER(?))`);
      parametros.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
  }
  return {
    where: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '',
    parametros,
  };
}

async function listar({ page, limit, categoria, estado, q }, connection = pool) {
  const filtros = construirFiltros({ categoria, estado, q });
  const offset = (page - 1) * limit;
  const [filas] = await connection.execute(
    `${SELECT_PRODUCTOS}
     ${filtros.where}
     ORDER BY p.nombre, p.id
     LIMIT ? OFFSET ?`,
    [...filtros.parametros, limit, offset]
  );
  const [conteo] = await connection.execute(
    `SELECT COUNT(*) AS total FROM Producto p ${filtros.where}`,
    filtros.parametros
  );
  return {
    data: filas,
    meta: { page, limit, total: Number(conteo[0].total) },
  };
}

async function obtenerPorId(id, connection = pool) {
  const [filas] = await connection.execute(
    `${SELECT_PRODUCTOS} WHERE p.id = ? LIMIT 1`,
    [id]
  );
  if (!filas[0]) return null;
  const [imagenes] = await connection.execute(
    'SELECT id AS id_imagen, url, orden FROM ImagenProducto WHERE Producto_id = ? ORDER BY orden, id',
    [id]
  );
  return { ...filas[0], imagenes };
}

async function obtenerCosto(id, connection = pool) {
  const [filas] = await connection.execute(
    'SELECT precio_compra, precio_venta FROM Producto WHERE id = ? LIMIT 1',
    [id]
  );
  return filas[0] || null;
}

async function existeCodigo(codigo, idExcluir, connection = pool) {
  const condiciones = ['codigo = ?'];
  const parametros = [codigo];
  if (idExcluir !== undefined && idExcluir !== null) {
    condiciones.push('id <> ?');
    parametros.push(idExcluir);
  }
  const [filas] = await connection.execute(
    `SELECT id FROM Producto WHERE ${condiciones.join(' AND ')} LIMIT 1`,
    parametros
  );
  return filas.length > 0;
}

async function obtenerCategoriaActiva(idCategoria, connection = pool) {
  const [filas] = await connection.execute(
    'SELECT id, estado FROM Categoria WHERE id = ? LIMIT 1',
    [idCategoria]
  );
  return filas[0] || null;
}

async function obtenerImpuestoPorDefecto(connection = pool) {
  const [filas] = await connection.execute(
    "SELECT id, porcentaje FROM Impuestos ORDER BY (nombre = 'IVA') DESC, id LIMIT 1",
    []
  );
  return filas[0] || null;
}

async function obtenerMargenDetal(connection = pool) {
  const [filas] = await connection.execute(
    "SELECT porcentaje FROM Tipo_Cliente WHERE LOWER(nombre) = LOWER('Al Detal') LIMIT 1",
    []
  );
  return filas[0] ? Number(filas[0].porcentaje) : 25;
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

async function crear(datos, connection = pool) {
  const [resultado] = await connection.execute(
    `INSERT INTO Producto (
       codigo, referencia, nombre, descripcion, talla, color,
       precio_compra, precio_venta, fecha_creacion, fecha_actualizacion,
       Categoria_id, Impuesto_id, estado
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_DATE, CURRENT_DATE, ?, ?, ?)`,
    [
      datos.codigo,
      datos.referencia || null,
      datos.nombre,
      datos.descripcion || null,
      datos.talla,
      datos.color,
      datos.precio_compra,
      datos.precio_venta,
      datos.id_categoria,
      datos.id_impuesto,
      datos.estado,
    ]
  );
  return Number(resultado.insertId);
}

async function crearInventario({ idProducto, cantidad, stockMinimo }, connection = pool) {
  const [resultado] = await connection.execute(
    `INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
     VALUES (?, ?, NULL, CURRENT_DATE, ?)`,
    [cantidad, stockMinimo, idProducto]
  );
  return Number(resultado.insertId);
}

const COLUMNAS_ACTUALIZABLES = {
  codigo: 'codigo',
  referencia: 'referencia',
  nombre: 'nombre',
  descripcion: 'descripcion',
  talla: 'talla',
  color: 'color',
  id_categoria: 'Categoria_id',
  precio_compra: 'precio_compra',
  precio_venta: 'precio_venta',
  estado: 'estado',
  motivo_inactivacion: 'motivo_inactivacion',
};

async function actualizar(id, cambios, connection = pool) {
  const columnas = Object.keys(cambios).filter((campo) => COLUMNAS_ACTUALIZABLES[campo]);
  if (columnas.length === 0) return true;
  const [resultado] = await connection.execute(
    `UPDATE Producto
     SET ${columnas.map((campo) => `${COLUMNAS_ACTUALIZABLES[campo]} = ?`).join(', ')},
         fecha_actualizacion = CURRENT_DATE
     WHERE id = ?`,
    [...columnas.map((campo) => cambios[campo]), id]
  );
  return resultado.affectedRows > 0;
}

async function actualizarStockMinimo(idProducto, stockMinimo, connection = pool) {
  await connection.execute(
    'UPDATE Inventario SET stock_minimo = ?, fecha_actualizacion = CURRENT_DATE WHERE Producto_id = ?',
    [stockMinimo, idProducto]
  );
}

async function contarDependencias(id, connection = pool) {
  const [filas] = await connection.execute(
    `SELECT
       (SELECT COUNT(*) FROM Detalle_Venta WHERE Producto_id = ?) AS ventas,
       (SELECT COUNT(*) FROM Detalle_Compra WHERE Producto_id = ?) AS compras,
       (SELECT COUNT(*) FROM Detalle_pedido WHERE Producto_id = ?) AS pedidos,
       (SELECT COUNT(*) FROM Detalle_devoluciones WHERE Producto_id = ?) AS devoluciones`,
    [id, id, id, id]
  );
  const fila = filas[0];
  return {
    ventas: Number(fila.ventas),
    compras: Number(fila.compras),
    pedidos: Number(fila.pedidos),
    devoluciones: Number(fila.devoluciones),
  };
}

async function eliminar(id, connection = pool) {
  await connection.execute(
    `DELETE m FROM Movimiento_Inventario m
     INNER JOIN Inventario i ON i.id = m.Inventario_id
     WHERE i.Producto_id = ?`,
    [id]
  );
  await connection.execute('DELETE FROM Inventario WHERE Producto_id = ?', [id]);
  const [resultado] = await connection.execute('DELETE FROM Producto WHERE id = ?', [id]);
  return resultado.affectedRows > 0;
}

async function contarImagenes(idProducto, connection = pool) {
  const [filas] = await connection.execute(
    'SELECT COUNT(*) AS total FROM ImagenProducto WHERE Producto_id = ?',
    [idProducto]
  );
  return Number(filas[0].total);
}

async function agregarImagen({ idProducto, url, orden }, connection = pool) {
  const [resultado] = await connection.execute(
    'INSERT INTO ImagenProducto (Producto_id, url, orden) VALUES (?, ?, ?)',
    [idProducto, url, orden]
  );
  return Number(resultado.insertId);
}

async function listarCatalogo({ categoria, q, talla, color }, connection = pool) {
  const filtros = construirFiltros({ categoria, q, talla, color, estado: 1 });
  const [filas] = await connection.execute(
    `${SELECT_CATALOGO}
     ${filtros.where}
     ORDER BY c.nombre, p.nombre, p.id`,
    filtros.parametros
  );
  return filas;
}

async function listarSinVentas({ meses }, connection = pool) {
  const [filas] = await connection.execute(
    `SELECT p.id AS id_producto,
            p.codigo,
            p.referencia,
            p.nombre,
            p.descripcion,
            p.talla,
            p.color,
            p.stock_reservado,
            p.Categoria_id AS id_categoria,
            c.nombre AS categoria,
            p.precio_venta,
            p.estado,
            i.cantidad AS existencia_fisica,
            i.stock_minimo,
            MAX(v.fecha_creacion) AS ultima_venta
     FROM Producto p
     INNER JOIN Categoria c ON c.id = p.Categoria_id
     LEFT JOIN Inventario i ON i.Producto_id = p.id
     LEFT JOIN Detalle_Venta dv ON dv.Producto_id = p.id
     LEFT JOIN Ventas v
       ON v.id = dv.Ventas_id AND v.estado = 'ACTIVA'
     WHERE p.estado = 1
     GROUP BY p.id, p.codigo, p.referencia, p.nombre, p.descripcion, p.talla,
              p.color, p.stock_reservado, p.Categoria_id, c.nombre,
              p.precio_venta, p.estado, i.cantidad, i.stock_minimo
     HAVING MAX(v.fecha_creacion) IS NULL
         OR MAX(v.fecha_creacion) < DATE_SUB(CURRENT_DATE, INTERVAL ? MONTH)
     ORDER BY ultima_venta, p.nombre, p.id`,
    [meses]
  );
  return filas;
}

async function listarVentasSemanales({ idProducto, desde, hasta }, connection = pool) {
  const [filas] = await connection.execute(
    `SELECT YEARWEEK(v.fecha_creacion, 3) AS semana,
            SUM(dv.cantidad) AS unidades_vendidas,
            SUM(dv.precio_total) AS total_vendido
     FROM Detalle_Venta dv
     INNER JOIN Ventas v ON v.id = dv.Ventas_id
     WHERE dv.Producto_id = ?
       AND v.estado = 'ACTIVA'
       AND v.fecha_creacion >= ?
       AND v.fecha_creacion < DATE_ADD(?, INTERVAL 1 DAY)
     GROUP BY YEARWEEK(v.fecha_creacion, 3)
     ORDER BY semana`,
    [idProducto, desde, hasta]
  );
  return filas;
}

async function listarExistenciasBajas(connection = pool) {
  const [filas] = await connection.execute(
    `SELECT p.id AS id_producto,
            p.nombre,
            p.Categoria_id AS id_categoria,
            c.nombre AS categoria,
            p.precio_venta,
            i.cantidad AS existencia_fisica,
            i.stock_minimo,
            ultima.fecha_compra AS ultima_fecha_compra,
            CONCAT_WS(' ', pr.primer_nombre, pr.segundo_nombre,
                      pr.primer_apellido, pr.segundo_apellido) AS ultimo_proveedor
     FROM Producto p
     INNER JOIN Categoria c ON c.id = p.Categoria_id
     INNER JOIN Inventario i ON i.Producto_id = p.id
     LEFT JOIN Detalle_Compra ultima
       ON ultima.id = (
         SELECT dc.id
         FROM Detalle_Compra dc
         WHERE dc.Producto_id = p.id
         ORDER BY dc.fecha_compra DESC, dc.id DESC
         LIMIT 1
       )
     LEFT JOIN Compras co ON co.id = ultima.Compras_id
     LEFT JOIN Proveedores pr ON pr.id = co.Proveedores_id
     WHERE p.estado = 1
       AND i.cantidad <= i.stock_minimo
     ORDER BY i.cantidad, i.stock_minimo DESC, p.nombre`,
    []
  );
  return filas;
}

module.exports = {
  ejecutarTransaccion,
  obtenerCosto,
  existeCodigo,
  obtenerCategoriaActiva,
  obtenerImpuestoPorDefecto,
  obtenerMargenDetal,
  crear,
  crearInventario,
  actualizar,
  actualizarStockMinimo,
  contarDependencias,
  eliminar,
  contarImagenes,
  agregarImagen,
  listar,
  obtenerPorId,
  listarCatalogo,
  listarSinVentas,
  listarVentasSemanales,
  listarExistenciasBajas,
};
