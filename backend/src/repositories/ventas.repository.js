const { pool } = require('../config/base-datos');

const CAMPOS_VENTA = `
  SELECT v.id AS id_venta,
         v.codigo,
         v.Clientes_id AS id_cliente,
         CONCAT_WS(' ', c.primer_nombre, c.segundo_nombre,
                   c.primer_apellido, c.segundo_apellido) AS cliente,
         c.documento AS documento_cliente,
         v.Credito_id AS id_credito,
         v.fecha_creacion AS fecha,
         v.valor_total AS total,
         v.pago,
         v.saldo_pendiente,
         v.tipo_transaccion,
         mp.nombre AS metodo_pago,
         v.estado
  FROM Ventas v
  INNER JOIN Clientes c ON c.id = v.Clientes_id
  LEFT JOIN Metodos_de_pago mp ON mp.id = v.Metodos_de_pago_id`;

function construirFiltros({ q, estado, desde, hasta, cliente, fecha }) {
  const condiciones = [];
  const parametros = [];

  if (q) {
    condiciones.push(`(
      LOWER(v.codigo) LIKE LOWER(?) OR
      CAST(v.id AS CHAR) LIKE ? OR
      CAST(v.valor_total AS CHAR) LIKE ? OR
      LOWER(c.documento) LIKE LOWER(?) OR
      LOWER(CONCAT_WS(' ', c.primer_nombre, c.segundo_nombre,
                      c.primer_apellido, c.segundo_apellido)) LIKE LOWER(?) OR
      CAST(v.fecha_creacion AS CHAR) LIKE ?
    )`);
    parametros.push(...Array(6).fill(`%${q}%`));
  }
  if (estado) {
    condiciones.push('LOWER(v.estado) = LOWER(?)');
    parametros.push(estado);
  }
  if (desde) {
    condiciones.push('v.fecha_creacion >= ?');
    parametros.push(desde);
  }
  if (hasta) {
    condiciones.push('v.fecha_creacion < DATE_ADD(?, INTERVAL 1 DAY)');
    parametros.push(hasta);
  }
  if (cliente) {
    if (/^\d+$/.test(cliente)) {
      condiciones.push('(v.Clientes_id = ? OR c.documento = ?)');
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
  if (fecha) {
    condiciones.push('DATE(v.fecha_creacion) = ?');
    parametros.push(fecha);
  }

  return {
    where: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '',
    parametros,
  };
}

async function listar(
  { page, limit, q, estado, desde, hasta, cliente, fecha },
  connection = pool
) {
  const filtros = construirFiltros({ q, estado, desde, hasta, cliente, fecha });
  const offset = (page - 1) * limit;
  const [filas] = await connection.execute(
    `${CAMPOS_VENTA}
     ${filtros.where}
     ORDER BY v.fecha_creacion DESC, v.id DESC
     LIMIT ? OFFSET ?`,
    [...filtros.parametros, limit, offset]
  );
  const [conteo] = await connection.execute(
    `SELECT COUNT(*) AS total
     FROM Ventas v
     INNER JOIN Clientes c ON c.id = v.Clientes_id
     ${filtros.where}`,
    filtros.parametros
  );
  return {
    data: filas,
    meta: { page, limit, total: Number(conteo[0].total) },
  };
}

async function listarParaReporte(
  { q, estado, desde, hasta, cliente, fecha },
  connection = pool
) {
  const filtros = construirFiltros({ q, estado, desde, hasta, cliente, fecha });
  const [filas] = await connection.execute(
    `${CAMPOS_VENTA}
     ${filtros.where}
     ORDER BY v.fecha_creacion DESC, v.id DESC`,
    filtros.parametros
  );
  return filas;
}

async function obtenerPorId(id, connection = pool) {
  const [ventas] = await connection.execute(
    `${CAMPOS_VENTA} WHERE v.id = ? LIMIT 1`,
    [id]
  );
  if (ventas.length === 0) return null;

  const [detalles] = await connection.execute(
    `SELECT dv.id AS id_detalle,
            dv.Producto_id AS id_producto,
            p.nombre AS producto,
            dv.cantidad,
            dv.precio_unitario,
            dv.precio_total AS subtotal
     FROM Detalle_Venta dv
     INNER JOIN Producto p ON p.id = dv.Producto_id
     WHERE dv.Ventas_id = ?
     ORDER BY dv.id`,
    [id]
  );
  return { ...ventas[0], detalles };
}

module.exports = { listar, listarParaReporte, obtenerPorId };
