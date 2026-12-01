/**
 * Servicio de Proveedores — Spec 006
 * Reglas de negocio RN-09, RN-10.
 *
 * PENDIENTES DE MIGRACIÓN (ver CAMBIOS.md sección 006 y PLAN_MIGRACIONES_PROPUESTAS.md):
 *   columnas ciudad, direccion, regimen, estado, nombre_contacto,
 *   apellido_contacto, tipo_documento_contacto, documento_contacto,
 *   categoria_productos, razon_social. Mientras no existan, se validan pero
 *   no se persisten físicamente; se documentan en plan.md de esta spec.
 */

const {
  listarProveedores,
  obtenerProveedorPorId,
  existeProveedorConNit,
  existeProveedorConDocumento,
  contarComprasDeProveedor,
  editarProveedor,
  eliminarProveedor,
} = require('./proveedores.repository');
const { pool } = require('../../config/db');
const { registrarHistorial } = require('../../utils/historial');

const MENSAJES = {
  CREADO: 'Se ha agregado correctamente el proveedor',
  EDITADO: 'Se ha modificado correctamente el proveedor',
  ESTADO: 'Estado del proveedor actualizado correctamente',
  ELIMINADO: 'Se ha eliminado correctamente el proveedor',
  DUPLICADO_NIT: 'Ya existe un proveedor con ese NIT',
  DUPLICADO_DOCUMENTO: 'Ya existe un proveedor con ese documento de contacto',
  NO_ENCONTRADO: 'Proveedor no encontrado',
  TIENE_COMPRAS: 'No se puede eliminar: el proveedor tiene compras asociadas',
  NO_MODIFICAR_NIT_RAZON: 'No se puede modificar NIT o razón social: el proveedor tiene compras registradas',
  SOLO_ACTIVO: 'Solo se puede modificar un proveedor activo',
};

async function validarCamposObligatorios(datos) {
  const { nit, razon_social, nombre_contacto, telefono } = datos;
  if (!nit || String(nit).trim().length === 0) {
    const err = new Error('El NIT es obligatorio');
    err.statusCode = 422;
    err.errorCode = 'NIT_REQUERIDO';
    throw err;
  }
  if (!razon_social || String(razon_social).trim().length < 2) {
    const err = new Error('La razón social es obligatoria');
    err.statusCode = 422;
    err.errorCode = 'RAZON_SOCIAL_REQUERIDA';
    throw err;
  }
  if (!nombre_contacto || String(nombre_contacto).trim().length < 2) {
    const err = new Error('El nombre de contacto es obligatorio');
    err.statusCode = 422;
    err.errorCode = 'CONTACTO_REQUERIDO';
    throw err;
  }
  if (!telefono || String(telefono).trim().length < 5) {
    const err = new Error('El teléfono es obligatorio');
    err.statusCode = 422;
    err.errorCode = 'TELEFONO_REQUERIDO';
    throw err;
  }
}

/**
 * Crear un proveedor (HU-45).
 * RF-PRO-01: NIT único, razón social, régimen, ciudad, contacto, correo, teléfono.
 */
async function crearProveedorService(datos) {
  await validarCamposObligatorios(datos);

  const { nit, documento } = datos;
  if (await existeProveedorConNit(nit)) {
    const err = new Error(MENSAJES.DUPLICADO_NIT);
    err.statusCode = 409;
    err.errorCode = 'NIT_DUPLICADO';
    throw err;
  }
  if (documento && await existeProveedorConDocumento(documento)) {
    const err = new Error(MENSAJES.DUPLICADO_DOCUMENTO);
    err.statusCode = 409;
    err.errorCode = 'DOCUMENTO_DUPLICADO';
    throw err;
  }

  const errEsquema = new Error(
    'No se puede registrar el proveedor completo: el esquema instalado no persiste razón social, régimen, ciudad, ubicación ni los datos/documento del contacto'
  );
  errEsquema.statusCode = 501;
  errEsquema.errorCode = 'PROVEEDOR_PENDIENTE_MIGRACION';
  throw errEsquema;
}

/**
 * Listar proveedores (HU-46).
 */
async function listarProveedoresService({ page, limit, estado, q }) {
  return listarProveedores({ page, limit, estado, q });
}

/**
 * Buscar proveedores (HU-47).
 */
async function buscarProveedoresService({ page, limit, estado, q }) {
  return listarProveedores({ page, limit, estado, q });
}

/**
 * Detalle de proveedor con últimas compras (HU-48).
 */
async function obtenerProveedorService(idProveedor) {
  const proveedor = await obtenerProveedorPorId(idProveedor);
  if (!proveedor) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'PROVEEDOR_NO_ENCONTRADO';
    throw err;
  }
  return proveedor;
}

/**
 * Editar proveedor (HU-49).
 * RF-PRO-05: impedir cambiar NIT y razón social si tiene compras;
 * solo se modifica un proveedor activo.
 */
async function editarProveedorService(idProveedor, datos, id_usuario) {
  const proveedor = await obtenerProveedorPorId(idProveedor);
  if (!proveedor) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'PROVEEDOR_NO_ENCONTRADO';
    throw err;
  }

  if (Number(proveedor.estado) !== 1) {
    const err = new Error('No se puede verificar que el proveedor esté activo porque el esquema no tiene columna estado');
    err.statusCode = 501;
    err.errorCode = 'ESTADO_PROVEEDOR_PENDIENTE_MIGRACION';
    throw err;
  }

  const compras = await contarComprasDeProveedor(idProveedor);
  if (datos.nit && datos.nit !== proveedor.nit && compras > 0) {
    const err = new Error(MENSAJES.NO_MODIFICAR_NIT_RAZON);
    err.statusCode = 409;
    err.errorCode = 'NIT_CON_COMPRAS';
    throw err;
  }

  const exito = await editarProveedor(idProveedor, datos);
  if (!exito) {
    const err = new Error('No se pudo actualizar el proveedor');
    err.statusCode = 500;
    err.errorCode = 'UPDATE_FAILED';
    throw err;
  }

  if (id_usuario) {
    await registrarHistorial(
      pool,
      {
        tabla: 'Proveedores',
        id_registro: idProveedor,
        accion: 'EDITAR',
        valores_nuevo: JSON.stringify(datos),
        id_usuario,
      }
    );
  }

  return { id: idProveedor, mensaje: MENSAJES.EDITADO };
}

/**
 * Cambiar estado de proveedor (HU-50).
 */
async function cambiarEstadoProveedorService(idProveedor, estado, id_usuario) {
  if (!['activo', 'inactivo', '1', '0', 1, 0].includes(estado)) {
    const err = new Error('Estado inválido: activo o inactivo');
    err.statusCode = 422;
    err.errorCode = 'ESTADO_INVALIDO';
    throw err;
  }
  const proveedor = await obtenerProveedorPorId(idProveedor);
  if (!proveedor) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'PROVEEDOR_NO_ENCONTRADO';
    throw err;
  }

  const schemaError = new Error('Cambiar el estado del proveedor requiere una columna estado, pendiente de migración');
  schemaError.statusCode = 501;
  schemaError.errorCode = 'ESTADO_PROVEEDOR_PENDIENTE_MIGRACION';
  throw schemaError;

}

/**
 * Eliminar proveedor (HU-51).
 * RF-PRO-07: solo proveedores sin compras asociadas.
 */
async function eliminarProveedorService(idProveedor, id_usuario) {
  const proveedor = await obtenerProveedorPorId(idProveedor);
  if (!proveedor) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'PROVEEDOR_NO_ENCONTRADO';
    throw err;
  }

  const compras = await contarComprasDeProveedor(idProveedor);
  if (compras > 0) {
    const err = new Error(MENSAJES.TIENE_COMPRAS);
    err.statusCode = 409;
    err.errorCode = 'PROVEEDOR_CON_COMPRAS';
    throw err;
  }

  const exito = await eliminarProveedor(idProveedor);
  if (!exito) {
    const err = new Error('No se pudo eliminar el proveedor');
    err.statusCode = 500;
    err.errorCode = 'DELETE_FAILED';
    throw err;
  }

  return { id: idProveedor, mensaje: MENSAJES.ELIMINADO };
}

module.exports = {
  crearProveedorService,
  listarProveedoresService,
  buscarProveedoresService,
  obtenerProveedorService,
  editarProveedorService,
  cambiarEstadoProveedorService,
  eliminarProveedorService,
  MENSAJES,
};
