const { pool } = require('../config/base-datos');

const CAMPOS_PEDIDO = `
  SELECT p.id AS id_pedido,
         p.codigo,
         p.Clientes_id AS id_cliente,
         CONCAT_WS(' ', c.primer_nombre, c.segundo_nombre,
                   c.primer_apellido, c.segundo_apellido) AS cliente,
         c.documento AS documento_cliente,
         p.Usuario_id AS id_vendedor,
         CONCAT_WS(' ', u.primer_nombre, u.segundo_nombre,
                   u.primer_apellido, u.segundo_apellido) AS vendedor,
         p.fecha_pedido,
         p.fecha_creacion AS fecha_registro,
         p.fecha_vencimiento,
         p.estado,
         p.observaciones,
         COALESCE((
           SELECT SUM(dp_total.precio_total)
           FROM Detalle_pedido dp_total
           WHERE dp_total.Pedidos_id = p.id
         ), 0) AS total_calculado
  FROM Pedidos p
  INNER JOIN Clientes c ON c.id = p.Clientes_id
  INNER JOIN Usuario u ON u.id = p.Usuario_id`;

function construirFiltros({ q, estado, desde, hasta, cliente }) {
  const condiciones = [];
  const parametros = [];

  if (q) {
    condiciones.push(`(
      LOWER(p.codigo) LIKE LOWER(?) OR
      CAST(p.fecha_pedido AS CHAR) LIKE ? OR
      CAST(COALESCE((
        SELECT SUM(dp_busqueda.precio_total)
        FROM Detalle_pedido dp_busqueda
        WHERE dp_busqueda.Pedidos_id = p.id
      ), 0) AS CHAR) LIKE ? OR
      LOWER(c.documento) LIKE LOWER(?) OR
      LOWER(c.primer_nombre) LIKE LOWER(?) OR
      LOWER(c.segundo_nombre) LIKE LOWER(?) OR
      LOWER(c.primer_apellido) LIKE LOWER(?) OR
      LOWER(c.segundo_apellido) LIKE LOWER(?)
    )`);
    parametros.push(...Array(8).fill(`%${q}%`));
  }
  if (estado) {
    condiciones.push('LOWER(p.estado) = LOWER(?)');
    parametros.push(estado);
  }
  if (desde) {
    condiciones.push('p.fecha_pedido >= ?');
    parametros.push(desde);
  }
  if (hasta) {
    condiciones.push('p.fecha_pedido < DATE_ADD(?, INTERVAL 1 DAY)');
    parametros.push(hasta);
  }
  if (cliente) {
    if (/^\d+$/.test(cliente)) {
      condiciones.push('(p.Clientes_id = ? OR c.documento = ?)');
      parametros.push(Number(cliente), cliente);
    } else {
      condiciones.push(`(
        LOWER(c.documento) LIKE LOWER(?) OR
        LOWER(CONCAT_WS(' ', c.primer_nombre, c.segundo_nombre,
                        c.primer_apellido, c.segundo_apellido)) LIKE LOWER(?)
      )`);
      parametros.push(`%${cliente}%`, `%${cliente}%`);
    }
  }

  return {
    where: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '',
    parametros,
  };
}

async function listar({ page, limit, q, estado, desde, hasta, cliente }, connection = pool) {
  const filtros = construirFiltros({ q, estado, desde, hasta, cliente });
  const offset = (page - 1) * limit;
  const [filas] = await connection.execute(
    `${CAMPOS_PEDIDO}
     ${filtros.where}
     ORDER BY p.fecha_pedido DESC, p.id DESC
     LIMIT ? OFFSET ?`,
    [...filtros.parametros, limit, offset]
  );
  const [conteo] = await connection.execute(
    `SELECT COUNT(*) AS total
     FROM Pedidos p
     INNER JOIN Clientes c ON c.id = p.Clientes_id
     INNER JOIN Usuario u ON u.id = p.Usuario_id
     ${filtros.where}`,
    filtros.parametros
  );
  return {
    data: filas,
    meta: { page, limit, total: Number(conteo[0].total) },
  };
}

async function obtenerPorId(id, connection = pool) {
  const [pedidos] = await connection.execute(
    `${CAMPOS_PEDIDO} WHERE p.id = ? LIMIT 1`,
    [id]
  );
  if (pedidos.length === 0) return null;

  const [detalles] = await connection.execute(
    `SELECT dp.id AS id_detalle,
            dp.Producto_id AS id_producto,
            pr.nombre AS producto,
            dp.cantidad,
            dp.precio_unitario,
            dp.precio_total AS subtotal
     FROM Detalle_pedido dp
     INNER JOIN Producto pr ON pr.id = dp.Producto_id
     WHERE dp.Pedidos_id = ?
     ORDER BY dp.id`,
    [id]
  );
  return { ...pedidos[0], detalles };
}

module.exports = { listar, obtenerPorId };
