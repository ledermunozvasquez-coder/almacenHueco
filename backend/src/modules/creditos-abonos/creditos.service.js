/**
 * Servicio de Créditos
 * Reglas de negocio RN-18, RN-19.
 * Orquesta transacciones entre repositorios.
 */

const {
  crearCredito,
  obtenerClienteParaCredito,
  obtenerCreditoActivoPorCliente,
  obtenerCreditoPorId,
  listarCreditos,
  cambiarEstadoCredito,
  anularCredito,
  obtenerCreditosPorVencer,
  obtenerCreditosVencidos
} = require('./creditos.repository');
const { pool } = require('../../config/db');

function errorDominio(mensaje, statusCode, errorCode) {
  const error = new Error(mensaje);
  error.statusCode = statusCode;
  error.errorCode = errorCode;
  return error;
}

/**
 * Crear un crédito (HU-80).
 * RN-18: Solo Administrador otorga créditos, solo a mayoristas activos;
 * un cliente tiene un solo crédito habilitado.
 * RN-19: Saldo del crédito = suma de saldos de pedidos a crédito.
 */
async function crearCreditoService(datosCredito, Usuario_id, rol) {
  if (rol !== 'Administrador') {
    const error = new Error('Solo el Administrador puede otorgar créditos');
    error.statusCode = 403;
    error.errorCode = 'ACCESS_DENIED';
    throw error;
  }

  const connection = await pool.getConnection();
  let idCredito;
  try {
    await connection.beginTransaction();

    const cliente = await obtenerClienteParaCredito(datosCredito.Clientes_id, connection, true);
    if (!cliente || Number(cliente.estado_cliente) !== 1 || String(cliente.tipo_cliente).toLowerCase() !== 'mayorista') {
      throw errorDominio('El crédito solo puede otorgarse a un cliente mayorista activo', 409, 'CLIENTE_NO_ELEGIBLE');
    }

    const creditoActivo = await obtenerCreditoActivoPorCliente(datosCredito.Clientes_id, connection, true);
    if (creditoActivo) {
      throw errorDominio('El cliente ya tiene un crédito habilitado', 409, 'CREDITO_ACTIVO_EXISTENTE');
    }

    idCredito = await crearCredito({
      ...datosCredito,
      id_otorgado_por: Usuario_id
    }, connection);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  return await obtenerCreditoPorId(idCredito);
}

/**
 * Listar créditos con filtros (HU-81, HU-82).
 * RF-CRE-04: Vendedor solo ve créditos de sus clientes asignados.
 */
async function listarCreditosService(filtros, rol, vendedorId) {
  if (!['Administrador', 'Vendedor'].includes(rol)) {
    throw errorDominio('No tiene permiso para consultar la cartera', 403, 'ACCESS_DENIED');
  }
  if (rol === 'Vendedor' && vendedorId) {
    filtros.vendedorId = vendedorId;
  }
  return listarCreditos(filtros);
}

/**
 * Obtener detalle de un crédito (HU-83).
 */
async function obtenerCreditoPorIdService(idCredito, rol, usuarioId) {
  if (!['Administrador', 'Vendedor'].includes(rol)) {
    throw errorDominio('No tiene permiso para consultar este crédito', 403, 'ACCESS_DENIED');
  }
  const credito = await obtenerCreditoPorId(idCredito);
  if (credito && rol === 'Vendedor' && Number(credito.id_vendedor_asignado) !== Number(usuarioId)) {
    return null;
  }
  return credito;
}

/**
 * Cambiar el estado de un crédito (HU-84).
 * RF-CRE-07: Impedir finalizar créditos con saldo.
 */
async function cambiarEstadoCreditoService(idCredito, nuevoEstado, motivo, Usuario_id, rol) {
  if (rol !== 'Administrador') {
    const error = new Error('Solo el Administrador puede cambiar el estado de un crédito');
    error.statusCode = 403;
    error.errorCode = 'ACCESS_DENIED';
    throw error;
  }
  if (!['habilitado', 'vencido', 'finalizado'].includes(nuevoEstado)) {
    throw errorDominio('Estado de crédito inválido', 422, 'ESTADO_INVALIDO');
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const credito = await obtenerCreditoPorId(idCredito, connection, true);
    if (!credito) {
      throw errorDominio('Crédito no encontrado', 404, 'CREDITO_NO_ENCONTRADO');
    }
    if (nuevoEstado === 'finalizado' && Number(credito.saldo_pendiente) > 0) {
      throw errorDominio('No se puede finalizar un crédito con saldo pendiente', 409, 'SALDO_PENDIENTE');
    }

    const exito = await cambiarEstadoCredito(idCredito, nuevoEstado, motivo, Usuario_id, connection);
    if (!exito) {
      throw errorDominio('No se pudo cambiar el estado del crédito', 500, 'UPDATE_FAILED');
    }
    await connection.commit();
    return await obtenerCreditoPorId(idCredito);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Anular un crédito (HU-85).
 * RF-CRE-08: Solo Administrador, bloquear nuevos pedidos a crédito.
 */
async function anularCreditoService(idCredito, motivo_anulacion, Usuario_id, rol) {
  if (rol !== 'Administrador') {
    const error = new Error('Solo el Administrador puede anular créditos');
    error.statusCode = 403;
    error.errorCode = 'ACCESS_DENIED';
    throw error;
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const credito = await obtenerCreditoPorId(idCredito, connection, true);
    if (!credito) {
      throw errorDominio('Crédito no encontrado', 404, 'CREDITO_NO_ENCONTRADO');
    }
    const exito = await anularCredito(idCredito, motivo_anulacion, Usuario_id, connection);
    if (!exito) {
      throw errorDominio('No se pudo anular el crédito', 500, 'UPDATE_FAILED');
    }
    await connection.commit();
    return await obtenerCreditoPorId(idCredito);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Consultar mis créditos (HU-86).
 */
async function obtenerMisCreditosService(idCliente, filtros, rol) {
  if (rol !== 'Cliente') {
    throw errorDominio('Este recurso está disponible solo para el Cliente autenticado', 403, 'ACCESS_DENIED');
  }
  throw errorDominio(
    'No se pueden filtrar créditos por usuario hasta definir el vínculo usuario-cliente con el módulo 008',
    501,
    'CLIENTE_NO_VINCULADO'
  );
}

/**
 * Obtener créditos por vencer (HU-94).
 */
async function obtenerCreditosPorVencerService(dias = 5, rol) {
  if (!['Administrador', 'Vendedor'].includes(rol)) {
    throw errorDominio('No tiene permiso para consultar la cartera por vencer', 403, 'ACCESS_DENIED');
  }
  return obtenerCreditosPorVencer(dias);
}

/**
 * Obtener créditos vencidos (HU-94, RF-CRE-21).
 */
async function obtenerCreditosVencidosService() {
  return obtenerCreditosVencidos();
}

/**
 * Registrar recordatorio (HU-94).
 * Pendiente TBD-02: mecanismo de notificaciones.
 */
async function registrarRecordatorioService(idCredito, Usuario_id) {
  throw errorDominio(
    'El envío de recordatorios requiere la integración de correo pendiente (TBD-02)',
    501,
    'NOT_IMPLEMENTED'
  );
}

module.exports = {
  crearCreditoService,
  listarCreditosService,
  obtenerCreditoPorIdService,
  cambiarEstadoCreditoService,
  anularCreditoService,
  obtenerMisCreditosService,
  obtenerCreditosPorVencerService,
  obtenerCreditosVencidosService,
  registrarRecordatorioService
};
