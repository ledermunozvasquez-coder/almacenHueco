const { pool } = require('../config/base-datos');

const CAMPOS_PROVEEDOR = `
  SELECT p.id AS id_proveedor,
         p.tipo_documento,
         p.documento,
         p.primer_nombre,
         p.segundo_nombre,
         p.primer_apellido,
         p.segundo_apellido,
         p.nit_proveedor AS nit,
         p.telefono,
         p.correo_electronico AS correo,
         p.razon_social,
         p.regimen,
         p.ciudad,
         p.ubicacion,
         p.direccion,
         p.nombre_contacto,
         p.apellido_contacto,
         p.tipo_documento_contacto,
         p.documento_contacto,
         p.categoria_productos,
         p.estado,
         p.fecha_creacion,
         p.fecha_actualizacion
  FROM Proveedores p`;

function construirFiltros({ q, estado }) {
  const condiciones = [];
  const parametros = [];
  if (estado !== undefined) {
    condiciones.push('p.estado = ?');
    parametros.push(estado);
  }
  if (q) {
    condiciones.push(`(
      LOWER(p.nit_proveedor) LIKE LOWER(?) OR
      LOWER(p.razon_social) LIKE LOWER(?) OR
      LOWER(p.ciudad) LIKE LOWER(?) OR
      LOWER(p.documento) LIKE LOWER(?) OR
      LOWER(p.telefono) LIKE LOWER(?) OR
      LOWER(p.correo_electronico) LIKE LOWER(?) OR
      LOWER(p.primer_nombre) LIKE LOWER(?) OR
      LOWER(p.segundo_nombre) LIKE LOWER(?) OR
      LOWER(p.primer_apellido) LIKE LOWER(?) OR
      LOWER(p.segundo_apellido) LIKE LOWER(?)
    )`);
    parametros.push(...Array(10).fill(`%${q}%`));
  }
  return {
    where: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '',
    parametros,
  };
}

async function listar({ page, limit, q, estado }, connection = pool) {
  const filtros = construirFiltros({ q, estado });
  const offset = (page - 1) * limit;
  const [filas] = await connection.execute(
    `${CAMPOS_PROVEEDOR}
     ${filtros.where}
     ORDER BY p.id
     LIMIT ? OFFSET ?`,
    [...filtros.parametros, limit, offset]
  );
  const [conteo] = await connection.execute(
    `SELECT COUNT(*) AS total FROM Proveedores p ${filtros.where}`,
    filtros.parametros
  );
  return {
    data: filas,
    meta: { page, limit, total: Number(conteo[0].total) },
  };
}

async function obtenerPorId(id, connection = pool) {
  const [filas] = await connection.execute(
    `${CAMPOS_PROVEEDOR} WHERE p.id = ? LIMIT 1`,
    [id]
  );
  if (filas.length === 0) {
    return null;
  }
  const [compras] = await connection.execute(
    `SELECT c.id AS id_compra,
            c.codigo,
            c.valor_total AS total,
            c.fecha_creacion AS fecha_compra,
            c.observaciones
     FROM Compras c
     WHERE c.Proveedores_id = ?
     ORDER BY c.fecha_creacion DESC, c.id DESC
     LIMIT 5`,
    [id]
  );
  return { ...filas[0], ultimas_compras: compras };
}

async function existeNit(nit, idExcluir, connection = pool) {
  const condiciones = ['nit_proveedor = ?'];
  const parametros = [nit];
  if (idExcluir !== undefined && idExcluir !== null) {
    condiciones.push('id <> ?');
    parametros.push(idExcluir);
  }
  const [filas] = await connection.execute(
    `SELECT id FROM Proveedores WHERE ${condiciones.join(' AND ')} LIMIT 1`,
    parametros
  );
  return filas.length > 0;
}

async function contarCompras(idProveedor, connection = pool) {
  const [filas] = await connection.execute(
    'SELECT COUNT(*) AS total FROM Compras WHERE Proveedores_id = ?',
    [idProveedor]
  );
  return Number(filas[0].total);
}

async function eliminar(idProveedor, connection = pool) {
  const [resultado] = await connection.execute(
    'DELETE FROM Proveedores WHERE id = ?',
    [idProveedor]
  );
  return resultado.affectedRows > 0;
}

const COLUMNAS = {
  nit: 'nit_proveedor',
  razon_social: 'razon_social',
  regimen: 'regimen',
  ciudad: 'ciudad',
  ubicacion: 'ubicacion',
  direccion: 'direccion',
  nombre_contacto: 'nombre_contacto',
  apellido_contacto: 'apellido_contacto',
  tipo_documento_contacto: 'tipo_documento_contacto',
  documento_contacto: 'documento_contacto',
  correo: 'correo_electronico',
  telefono: 'telefono',
  categoria_productos: 'categoria_productos',
  estado: 'estado',
};

async function crear(datos, connection = pool) {
  const [resultado] = await connection.execute(
    `INSERT INTO Proveedores (
       tipo_documento, documento, primer_nombre, nit_proveedor, telefono,
       correo_electronico, razon_social, regimen, ciudad, ubicacion, direccion,
       nombre_contacto, apellido_contacto, tipo_documento_contacto,
       documento_contacto, categoria_productos, estado,
       fecha_creacion, fecha_actualizacion
     ) VALUES ('NIT', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, CURRENT_DATE, CURRENT_DATE)`,
    [
      datos.nit,
      datos.razon_social.slice(0, 45),
      datos.nit,
      datos.telefono,
      datos.correo,
      datos.razon_social,
      datos.regimen,
      datos.ciudad,
      datos.ubicacion,
      datos.direccion,
      datos.nombre_contacto,
      datos.apellido_contacto,
      datos.tipo_documento_contacto,
      datos.documento_contacto,
      datos.categoria_productos || null,
    ]
  );
  return Number(resultado.insertId);
}

async function actualizar(id, cambios, connection = pool) {
  const campos = Object.keys(cambios).filter((campo) => COLUMNAS[campo]);
  if (campos.length === 0) return true;
  const asignaciones = campos.map((campo) => `${COLUMNAS[campo]} = ?`);
  const valores = campos.map((campo) => cambios[campo]);
  if (cambios.nit !== undefined) {
    asignaciones.push('documento = ?');
    valores.push(cambios.nit);
  }
  if (cambios.razon_social !== undefined) {
    asignaciones.push('primer_nombre = ?');
    valores.push(cambios.razon_social.slice(0, 45));
  }
  const [resultado] = await connection.execute(
    `UPDATE Proveedores
     SET ${asignaciones.join(', ')}, fecha_actualizacion = CURRENT_DATE
     WHERE id = ?`,
    [...valores, id]
  );
  return resultado.affectedRows > 0;
}

async function existeDocumento(documento, idExcluir, connection = pool) {
  const condiciones = ['documento = ?'];
  const parametros = [documento];
  if (idExcluir !== undefined && idExcluir !== null) {
    condiciones.push('id <> ?');
    parametros.push(idExcluir);
  }
  const [filas] = await connection.execute(
    `SELECT id FROM Proveedores WHERE ${condiciones.join(' AND ')} LIMIT 1`,
    parametros
  );
  return filas.length > 0;
}

module.exports = {
  crear,
  actualizar,
  existeDocumento,
  listar,
  obtenerPorId,
  existeNit,
  contarCompras,
  eliminar,
};
