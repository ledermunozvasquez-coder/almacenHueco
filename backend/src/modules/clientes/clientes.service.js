/**
 * Servicio de Clientes — Spec 008
 * Reglas de negocio RN-13.
 */

const {
  listarClientes,
  obtenerClientePorId,
  existeClienteConDocumento,
  contarPedidosDeCliente,
  editarCliente,
  cambiarEstadoCliente,
  eliminarCliente,
} = require('./clientes.repository');
const { pool } = require('../../config/db');
const { registrarHistorial } = require('../../utils/historial');

const MENSAJES = {
  CREADO: 'Cliente registrado correctamente',
  EDITADO: 'Datos del cliente actualizados correctamente',
  ESTADO: 'Estado del cliente actualizado correctamente',
  ELIMINADO: 'Cliente eliminado correctamente',
  DUPLICADO_DOCUMENTO: 'Ya existe un cliente con ese documento',
  NO_ENCONTRADO: 'Cliente no encontrado',
  TIPO_CLIENTE_INVALIDO: 'Tipo de cliente inválido (mayorista o detal)',
  TIENE_PEDIDOS: 'No se puede eliminar: el cliente tiene pedidos registrados',
  CLIENTE_INACTIVO: 'El cliente está inactivo y no puede realizar operaciones nuevas',
};

/**
 * Crear un cliente (HU-60).
 * RF-CLI-01, RF-CLI-02: tipo, documento, correo; NIT y razón social únicos (pendientes de migración).
 */
async function crearClienteService(datos) {
  const {
    tipo_cliente, tipo_documento, numero_documento, nombre_contacto, apellido, correo, telefono,
  } = datos;

  if (!['mayorista', 'detal'].includes(tipo_cliente)) {
    const err = new Error(MENSAJES.TIPO_CLIENTE_INVALIDO);
    err.statusCode = 422;
    err.errorCode = 'TIPO_CLIENTE_INVALIDO';
    throw err;
  }
  if (!tipo_documento || !numero_documento || !nombre_contacto || !apellido || !correo || !telefono) {
    const err = new Error('Todos los campos obligatorios deben diligenciarse');
    err.statusCode = 422;
    err.errorCode = 'CAMPOS_OBLIGATORIOS';
    throw err;
  }

  if (await existeClienteConDocumento(numero_documento)) {
    const err = new Error(MENSAJES.DUPLICADO_DOCUMENTO);
    err.statusCode = 409;
    err.errorCode = 'DOCUMENTO_DUPLICADO';
    throw err;
  }

  const errEsquema = new Error(
    'No se puede registrar el cliente completo: el esquema instalado no persiste dirección, ciudad, NIT/razón social, asignación de vendedor ni autorización en Clientes'
  );
  errEsquema.statusCode = 501;
  errEsquema.errorCode = 'CLIENTE_PENDIENTE_MIGRACION';
  throw errEsquema;
}

/**
 * Listar clientes (HU-61).
 */
async function listarClientesService({ page, limit, tipo, estado, q }) {
  return listarClientes({ page, limit, tipo, estado, q });
}

/**
 * Buscar clientes (HU-62).
 */
async function buscarClientesService({ page, limit, tipo, estado, q }) {
  return listarClientes({ page, limit, tipo, estado, q });
}

/**
 * Detalle de cliente con crédito y últimos pedidos (HU-63).
 */
async function obtenerClienteService(idCliente) {
  const cliente = await obtenerClientePorId(idCliente);
  if (!cliente) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'CLIENTE_NO_ENCONTRADO';
    throw err;
  }
  return cliente;
}

/**
 * Editar cliente (HU-64).
 */
async function editarClienteService(idCliente, datos, id_usuario) {
  const cliente = await obtenerClientePorId(idCliente);
  if (!cliente) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'CLIENTE_NO_ENCONTRADO';
    throw err;
  }

  if (datos.numero_documento && datos.numero_documento !== cliente.numero_documento) {
    const existe = await existeClienteConDocumento(datos.numero_documento, idCliente);
    if (existe) {
      const err = new Error(MENSAJES.DUPLICADO_DOCUMENTO);
      err.statusCode = 409;
      err.errorCode = 'DOCUMENTO_DUPLICADO';
      throw err;
    }
  }

  const exito = await editarCliente(idCliente, datos);
  if (!exito) {
    const err = new Error('No se pudo actualizar el cliente');
    err.statusCode = 500;
    err.errorCode = 'UPDATE_FAILED';
    throw err;
  }

  if (id_usuario) {
    await registrarHistorial(
      pool,
      {
        tabla: 'Clientes',
        id_registro: idCliente,
        accion: 'EDITAR',
        valores_nuevo: JSON.stringify(datos),
        id_usuario,
      }
    );
  }

  return { id: idCliente, mensaje: MENSAJES.EDITADO };
}

/**
 * Eliminar cliente (HU-65).
 * RF-CLI-07: solo clientes sin pedidos.
 */
async function eliminarClienteService(idCliente, id_usuario) {
  const cliente = await obtenerClientePorId(idCliente);
  if (!cliente) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'CLIENTE_NO_ENCONTRADO';
    throw err;
  }

  const pedidos = await contarPedidosDeCliente(idCliente);
  if (pedidos > 0) {
    const err = new Error(MENSAJES.TIENE_PEDIDOS);
    err.statusCode = 409;
    err.errorCode = 'CLIENTE_CON_PEDIDOS';
    throw err;
  }

  const exito = await eliminarCliente(idCliente);
  if (!exito) {
    const err = new Error('No se pudo eliminar el cliente');
    err.statusCode = 500;
    err.errorCode = 'DELETE_FAILED';
    throw err;
  }

  if (id_usuario) {
    await registrarHistorial(
      pool,
      {
        tabla: 'Clientes',
        id_registro: idCliente,
        accion: 'ELIMINAR',
        valores_anterior: JSON.stringify({ numero_documento: cliente.numero_documento }),
        id_usuario,
      }
    );
  }

  return { id: idCliente, mensaje: MENSAJES.ELIMINADO };
}

/**
 * Cambiar estado de cliente (HU-66).
 * RF-CLI-08: cliente inactivo no puede hacer pedidos ni compras nuevas.
 */
async function cambiarEstadoClienteService(idCliente, estado, id_usuario) {
  if (!['activo', 'inactivo', '1', '0', 1, 0].includes(estado)) {
    const err = new Error('Estado inválido: activo o inactivo');
    err.statusCode = 422;
    err.errorCode = 'ESTADO_INVALIDO';
    throw err;
  }
  const estadoNumerico = estado === 'activo' || estado === 1 || estado === '1' ? 1 : 0;

  const cliente = await obtenerClientePorId(idCliente);
  if (!cliente) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'CLIENTE_NO_ENCONTRADO';
    throw err;
  }

  const exito = await cambiarEstadoCliente(idCliente, estadoNumerico);
  if (!exito) {
    const err = new Error('No se pudo cambiar el estado');
    err.statusCode = 500;
    err.errorCode = 'UPDATE_FAILED';
    throw err;
  }

  if (id_usuario) {
    await registrarHistorial(
      pool,
      {
        tabla: 'Clientes',
        id_registro: idCliente,
        accion: `CAMBIO_ESTADO_${estadoNumerico}`,
        valores_nuevo: JSON.stringify({ estado: estadoNumerico }),
        id_usuario,
      }
    );
  }

  return {
    id: idCliente,
    estado: estadoNumerico === 1 ? 'activo' : 'inactivo',
    mensaje: MENSAJES.ESTADO,
  };
}

module.exports = {
  crearClienteService,
  listarClientesService,
  buscarClientesService,
  obtenerClienteService,
  editarClienteService,
  eliminarClienteService,
  cambiarEstadoClienteService,
  MENSAJES,
};
