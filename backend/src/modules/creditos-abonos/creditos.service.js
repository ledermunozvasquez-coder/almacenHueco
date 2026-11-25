/**
 * Servicio de Créditos
 * Reglas de negocio RN-18, RN-19.
 * Orquesta transacciones entre repositorios.
 */

const {
  crearCredito,
  obtenerCreditoPorId,
  listarCreditos,
  cambiarEstadoCredito,
  anularCredito,
  obtenerCreditosPorVencer,
  obtenerCreditosVencidos,
  registrarRecordatorio
} = require('./creditos.repository');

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

  const idCredito = await crearCredito({
    ...datosCredito,
    id_otorgado_por: Usuario_id
  });

  return await obtenerCreditoPorId(idCredito);
}

/**
 * Listar créditos con filtros (HU-81, HU-82).
 * RF-CRE-04: Vendedor solo ve créditos de sus clientes asignados.
 */
async function listarCreditosService(filtros, rol, vendedorId) {
  if (rol === 'Vendedor' && vendedorId) {
    filtros.vendedorId = vendedorId;
  }
  return listarCreditos(filtros);
}

/**
 * Obtener detalle de un crédito (HU-83).
 */
async function obtenerCreditoPorIdService(idCredito) {
  return obtenerCreditoPorId(idCredito);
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

  if (nuevoEstado === 'finalizado') {
    const credito = await obtenerCreditoPorId(idCredito);
    if (credito && credito.saldo_pendiente > 0) {
      const error = new Error('No se puede finalizar un crédito con saldo pendiente');
      error.statusCode = 409;
      error.errorCode = 'SALDO_PENDIENTE';
      throw error;
    }
  }

  const exito = await cambiarEstadoCredito(idCredito, nuevoEstado, motivo, Usuario_id);
  if (!exito) {
    const error = new Error('No se pudo cambiar el estado del crédito');
    error.statusCode = 500;
    error.errorCode = 'UPDATE_FAILED';
    throw error;
  }

  return await obtenerCreditoPorId(idCredito);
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

  const exito = await anularCredito(idCredito, motivo_anulacion, Usuario_id);
  if (!exito) {
    const error = new Error('No se pudo anular el crédito');
    error.statusCode = 500;
    error.errorCode = 'UPDATE_FAILED';
    throw error;
  }

  return await obtenerCreditoPorId(idCredito);
}

/**
 * Consultar mis créditos (HU-86).
 */
async function obtenerMisCreditosService(idCliente, filtros) {
  filtros.cliente = idCliente;
  return listarCreditos(filtros);
}

/**
 * Obtener créditos por vencer (HU-94).
 */
async function obtenerCreditosPorVencerService(dias = 5) {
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
  const exito = await registrarRecordatorio(idCredito, Usuario_id);
  if (!exito) {
    const error = new Error('No se pudo registrar el recordatorio');
    error.statusCode = 500;
    error.errorCode = 'UPDATE_FAILED';
    throw error;
  }
  return { idCredito, registrado: true, nota: 'Recordatorio registrado (envío pendiente TBD-02)' };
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
