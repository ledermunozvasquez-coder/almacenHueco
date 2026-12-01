const { pool } = require('../config/base-datos');

const CAMPOS_CREDITO = `
  SELECT cr.id AS id_credito,
         cr.Clientes_id AS id_cliente,
         CONCAT_WS(' ', c.primer_nombre, c.segundo_nombre,
                   c.primer_apellido, c.segundo_apellido) AS cliente,
         c.documento AS documento_cliente,
         tc.nombre AS tipo_cliente,
         cr.cupo_maximo,
         cr.cuotas,
         cr.saldo_pendiente,
         cr.fecha_creacion,
         cr.fecha_actualizacion,
         cr.estado_credito
  FROM Credito cr
  INNER JOIN Clientes c ON c.id = cr.Clientes_id
  INNER JOIN Tipo_Cliente tc ON tc.id = c.Tipo_Cliente_id`;

const CAMPOS_ABONO = `
  SELECT a.id AS id_abono,
         a.Credito_id AS id_credito,
         cr.Clientes_id AS id_cliente,
         CONCAT_WS(' ', c.primer_nombre, c.segundo_nombre,
                   c.primer_apellido, c.segundo_apellido) AS cliente,
         c.documento AS documento_cliente,
         a.monto,
         a.fecha,
         a.observaciones,
         mp.nombre AS metodo_pago
  FROM Abonos a
  INNER JOIN Credito cr ON cr.id = a.Credito_id
  INNER JOIN Clientes c ON c.id = cr.Clientes_id
  INNER JOIN Metodos_de_pago mp ON mp.id = a.Metodos_de_pago_id`;

function construirFiltrosCreditos({ q, estado }) {
  const condiciones = [];
  const parametros = [];
  if (q) {
    condiciones.push(`(
      LOWER(c.documento) LIKE LOWER(?) OR
      LOWER(c.primer_nombre) LIKE LOWER(?) OR
      LOWER(c.segundo_nombre) LIKE LOWER(?) OR
      LOWER(c.primer_apellido) LIKE LOWER(?) OR
      LOWER(c.segundo_apellido) LIKE LOWER(?) OR
      CAST(cr.cupo_maximo AS CHAR) LIKE ? OR
      CAST(cr.fecha_creacion AS CHAR) LIKE ? OR
      LOWER(cr.estado_credito) LIKE LOWER(?)
    )`);
    parametros.push(...Array(8).fill(`%${q}%`));
  }
  if (estado) {
    condiciones.push('LOWER(cr.estado_credito) = LOWER(?)');
    parametros.push(estado);
  }
  return {
    where: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '',
    parametros,
  };
}

const ORDEN_CREDITOS = {
  fecha: 'cr.fecha_creacion',
  valor: 'cr.cupo_maximo',
  estado: 'cr.estado_credito',
  cliente: 'c.primer_nombre',
};

async function listarCreditos(
  { page, limit, q, estado, sort = 'fecha', order = 'desc' },
  connection = pool
) {
  const filtros = construirFiltrosCreditos({ q, estado });
  const offset = (page - 1) * limit;
  const columnaOrden = ORDEN_CREDITOS[sort] || ORDEN_CREDITOS.fecha;
  const direccion = order === 'asc' ? 'ASC' : 'DESC';
  const [filas] = await connection.execute(
    `${CAMPOS_CREDITO}
     ${filtros.where}
     ORDER BY ${columnaOrden} ${direccion}, cr.id DESC
     LIMIT ? OFFSET ?`,
    [...filtros.parametros, limit, offset]
  );
  const [conteo] = await connection.execute(
    `SELECT COUNT(*) AS total
     FROM Credito cr
     INNER JOIN Clientes c ON c.id = cr.Clientes_id
     INNER JOIN Tipo_Cliente tc ON tc.id = c.Tipo_Cliente_id
     ${filtros.where}`,
    filtros.parametros
  );
  return {
    data: filas,
    meta: { page, limit, total: Number(conteo[0].total) },
  };
}

async function obtenerCreditoPorId(id, connection = pool) {
  const [creditos] = await connection.execute(
    `${CAMPOS_CREDITO} WHERE cr.id = ? LIMIT 1`,
    [id]
  );
  if (creditos.length === 0) return null;
  const [abonos] = await connection.execute(
    `SELECT a.id AS id_abono,
            a.monto,
            a.fecha,
            a.observaciones,
            mp.nombre AS metodo_pago
     FROM Abonos a
     INNER JOIN Metodos_de_pago mp ON mp.id = a.Metodos_de_pago_id
     WHERE a.Credito_id = ?
     ORDER BY a.fecha DESC, a.id DESC`,
    [id]
  );
  return { ...creditos[0], abonos };
}

function construirFiltrosAbonos({ q, cliente, desde, hasta }) {
  const condiciones = [];
  const parametros = [];
  if (q) {
    condiciones.push(`(
      CAST(a.monto AS CHAR) LIKE ? OR
      CAST(a.fecha AS CHAR) LIKE ? OR
      LOWER(a.observaciones) LIKE LOWER(?) OR
      LOWER(c.documento) LIKE LOWER(?) OR
      LOWER(c.primer_nombre) LIKE LOWER(?) OR
      LOWER(c.segundo_nombre) LIKE LOWER(?) OR
      LOWER(c.primer_apellido) LIKE LOWER(?) OR
      LOWER(c.segundo_apellido) LIKE LOWER(?)
    )`);
    parametros.push(...Array(8).fill(`%${q}%`));
  }
  if (cliente) {
    if (/^\d+$/.test(cliente)) {
      condiciones.push('(cr.Clientes_id = ? OR c.documento = ?)');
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
  if (desde) {
    condiciones.push('a.fecha >= ?');
    parametros.push(desde);
  }
  if (hasta) {
    condiciones.push('a.fecha < DATE_ADD(?, INTERVAL 1 DAY)');
    parametros.push(hasta);
  }
  return {
    where: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '',
    parametros,
  };
}

async function listarAbonos(
  { page, limit, q, cliente, desde, hasta },
  connection = pool
) {
  const filtros = construirFiltrosAbonos({ q, cliente, desde, hasta });
  const offset = (page - 1) * limit;
  const [filas] = await connection.execute(
    `${CAMPOS_ABONO}
     ${filtros.where}
     ORDER BY a.fecha DESC, a.id DESC
     LIMIT ? OFFSET ?`,
    [...filtros.parametros, limit, offset]
  );
  const [conteo] = await connection.execute(
    `SELECT COUNT(*) AS total
     FROM Abonos a
     INNER JOIN Credito cr ON cr.id = a.Credito_id
     INNER JOIN Clientes c ON c.id = cr.Clientes_id
     INNER JOIN Metodos_de_pago mp ON mp.id = a.Metodos_de_pago_id
     ${filtros.where}`,
    filtros.parametros
  );
  return {
    data: filas,
    meta: { page, limit, total: Number(conteo[0].total) },
  };
}

async function obtenerAbonoPorId(id, connection = pool) {
  const [filas] = await connection.execute(
    `${CAMPOS_ABONO} WHERE a.id = ? LIMIT 1`,
    [id]
  );
  return filas[0] || null;
}

async function actualizarEstadoCredito(id, estado, connection = pool) {
  const [resultado] = await connection.execute(
    `UPDATE Credito
     SET estado_credito = ?, fecha_actualizacion = CURRENT_DATE()
     WHERE id = ?`,
    [estado, id]
  );
  if (resultado.affectedRows > 0) return true;
  const [filas] = await connection.execute(
    'SELECT id FROM Credito WHERE id = ? LIMIT 1',
    [id]
  );
  return filas.length > 0;
}

module.exports = {
  listarCreditos,
  obtenerCreditoPorId,
  listarAbonos,
  obtenerAbonoPorId,
  actualizarEstadoCredito,
};
