/**
 * Servicio de Abonos
 * Reglas de negocio RN-20, RN-21.
 * Orquesta transacciones entre repositorios.
 */

const {
  crearAbono,
  obtenerAbonoPorId,
  listarAbonos,
  verificarAbono,
  anularAbono,
  obtenerAbonosPendientes,
  obtenerSaldoPedido,
  actualizarSaldoPedido,
  actualizarSaldoCredito,
  obtenerCreditoPorPedido
} = require('./abonos.repository');
const { obtenerCreditoPorId } = require('./creditos.repository');

const { pool } = require('../../config/db');

function dineroEnCentavos(valor) {
  const numero = Number(valor);
  return Number.isFinite(numero) ? Math.round(numero * 100) : NaN;
}

function errorDominio(mensaje, statusCode, errorCode) {
  const error = new Error(mensaje);
  error.statusCode = statusCode;
  error.errorCode = errorCode;
  return error;
}

/**
 * Registrar un abono por la bodega (HU-87).
 * Estado: pagado. Afecta saldos inmediatamente.
 * Transacción: Abono + Pedidos.total_abonado/saldo + Credito.saldo_pendiente.
 * RN-20: Abono no supera saldo del pedido.
 */
async function registrarAbonoBodega(datosAbono, Usuario_id) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const { id_pedido, monto, metodo_pago, soporte_url, id_cliente } = datosAbono;

    // Validar monto mayor a cero (RF-CRE-10)
    const montoCentavos = dineroEnCentavos(monto);
    if (!Number.isFinite(montoCentavos) || montoCentavos <= 0) {
      const error = new Error('El monto del abono debe ser mayor a cero');
      error.statusCode = 422;
      error.errorCode = 'MONTO_INVALIDO';
      throw error;
    }

    // Obtener saldo actual del pedido
    const saldoPedido = await obtenerSaldoPedido(id_pedido, connection, true);
    if (!saldoPedido) {
      const error = new Error('Pedido no encontrado');
      error.statusCode = 404;
      error.errorCode = 'PEDIDO_NO_ENCONTRADO';
      throw error;
    }

    // RN-20: abono no supera saldo
    if (montoCentavos > dineroEnCentavos(saldoPedido.saldo)) {
      const error = new Error(`El abono (${monto}) excede el saldo del pedido (${saldoPedido.saldo})`);
      error.statusCode = 422;
      error.errorCode = 'ABONO_EXCEDE_SALDO';
      throw error;
    }

    if (saldoPedido.metodo_pago !== 'credito') {
      throw errorDominio(
        'El SQL actual exige Credito_id para registrar abonos de pedidos sin crédito; se requiere una decisión de esquema',
        501,
        'ABONO_SCHEMA_INCOMPATIBLE'
      );
    }
    const credito = await obtenerCreditoPorPedido(id_pedido, connection, true);
    if (!credito) {
      throw errorDominio(
        'No se encontró el crédito habilitado asociado al pedido',
        409,
        'CREDITO_NO_ENCONTRADO'
      );
    }

    const nuevoTotalAbonado =
      (dineroEnCentavos(saldoPedido.total_abonado || 0) + montoCentavos) / 100;
    const nuevoSaldo = (dineroEnCentavos(saldoPedido.total) - dineroEnCentavos(nuevoTotalAbonado)) / 100;

    // Crear abono con estado pagado
    const idAbono = await crearAbono({
      ...datosAbono,
      id_cliente: saldoPedido.Clientes_id,
      Credito_id: credito.id,
      estado: 'pagado',
      registrado_por: 'bodega',
      codigo: `ABO-${Date.now().toString().slice(-6)}`
    }, connection);

    // Actualizar saldo del pedido
    await actualizarSaldoPedido(id_pedido, nuevoTotalAbonado, nuevoSaldo, connection);

    // Si el pedido es a crédito, actualizar saldo del crédito
    if (montoCentavos > dineroEnCentavos(credito.saldo_pendiente)) {
      const error = new Error('El abono supera el saldo pendiente del crédito');
      error.statusCode = 409;
      error.errorCode = 'SALDO_CREDITO_INCONSISTENTE';
      throw error;
    }
    const nuevoSaldoCredito = (dineroEnCentavos(credito.saldo_pendiente) - montoCentavos) / 100;
    await actualizarSaldoCredito(credito.id, nuevoSaldoCredito, connection);

    await connection.commit();
    return await obtenerAbonoPorId(idAbono);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Registrar un abono como cliente (HU-88).
 * Estado: pendiente. No afecta saldos hasta verificación.
 */
async function registrarAbonoCliente(datosAbono, Usuario_id) {
  const { id_pedido, monto, metodo_pago, soporte_url, id_cliente } = datosAbono;
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    if (dineroEnCentavos(monto) <= 0) {
      const error = new Error('El monto del abono debe ser mayor a cero');
      error.statusCode = 422;
      error.errorCode = 'MONTO_INVALIDO';
      throw error;
    }

    const saldoPedido = await obtenerSaldoPedido(id_pedido, connection, true);
    if (!saldoPedido) {
      const error = new Error('Pedido no encontrado');
      error.statusCode = 404;
      error.errorCode = 'PEDIDO_NO_ENCONTRADO';
      throw error;
    }
    if (Number(saldoPedido.Clientes_id) !== Number(id_cliente)) {
      const error = new Error('El pedido no pertenece al cliente autenticado');
      error.statusCode = 403;
      error.errorCode = 'ACCESS_DENIED';
      throw error;
    }
    if (dineroEnCentavos(monto) > dineroEnCentavos(saldoPedido.saldo)) {
      const error = new Error(`El abono (${monto}) excede el saldo del pedido (${saldoPedido.saldo})`);
      error.statusCode = 422;
      error.errorCode = 'ABONO_EXCEDE_SALDO';
      throw error;
    }

    if (saldoPedido.metodo_pago !== 'credito') {
      throw errorDominio(
        'El SQL actual exige Credito_id para registrar abonos de pedidos sin crédito; se requiere una decisión de esquema',
        501,
        'ABONO_SCHEMA_INCOMPATIBLE'
      );
    }
    const credito = await obtenerCreditoPorPedido(id_pedido, connection, true);
    if (!credito) {
      throw errorDominio(
        'No se encontró el crédito habilitado asociado al pedido',
        409,
        'CREDITO_NO_ENCONTRADO'
      );
    }

    const idAbono = await crearAbono({
      ...datosAbono,
      Credito_id: credito.id,
      estado: 'pendiente',
      registrado_por: 'cliente',
      codigo: `ABO-${Date.now().toString().slice(-6)}`
    }, connection);

    await connection.commit();
    return await obtenerAbonoPorId(idAbono);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Verificar o rechazar un abono pendiente (HU-88, PATCH /abonos/:id/verificacion).
 * Transacción: Abono.estado + Pedidos.saldo + Credito.saldo_pendiente.
 */
async function verificarAbonoService(idAbono, nuevoEstado, motivo, Usuario_id) {
  if (!['pagado', 'anulado'].includes(nuevoEstado)) {
    throw errorDominio('Estado de verificación inválido', 422, 'ESTADO_INVALIDO');
  }
  if (nuevoEstado === 'anulado' && (typeof motivo !== 'string' || !motivo.trim())) {
    throw errorDominio('El motivo es obligatorio al rechazar un abono', 422, 'MOTIVO_REQUERIDO');
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const abono = await obtenerAbonoPorId(idAbono, connection, true);
    if (!abono) {
      const error = new Error('Abono no encontrado');
      error.statusCode = 404;
      error.errorCode = 'ABONO_NO_ENCONTRADO';
      throw error;
    }

    if (abono.estado !== 'pendiente') {
      const error = new Error(`El abono ya está en estado ${abono.estado}`);
      error.statusCode = 409;
      error.errorCode = 'ABONO_NO_PENDIENTE';
      throw error;
    }

    let saldoPedido = null;
    let credito = null;
    if (nuevoEstado === 'pagado') {
      saldoPedido = await obtenerSaldoPedido(abono.id_pedido, connection, true);
      if (!saldoPedido) {
        const error = new Error('Pedido no encontrado');
        error.statusCode = 404;
        error.errorCode = 'PEDIDO_NO_ENCONTRADO';
        throw error;
      }
      const montoCentavos = dineroEnCentavos(abono.monto);
      if (montoCentavos > dineroEnCentavos(saldoPedido.saldo)) {
        const error = new Error('El abono ya no cabe en el saldo pendiente del pedido');
        error.statusCode = 409;
        error.errorCode = 'ABONO_EXCEDE_SALDO';
        throw error;
      }
      if (saldoPedido.metodo_pago === 'credito') {
        credito = await obtenerCreditoPorId(abono.Credito_id, connection, true);
        if (!credito) {
          throw errorDominio('No se encontró el crédito asociado al abono', 409, 'CREDITO_NO_ENCONTRADO');
        }
        if (montoCentavos > dineroEnCentavos(credito.saldo_pendiente)) {
          throw errorDominio(
            'El abono supera el saldo pendiente del crédito',
            409,
            'SALDO_CREDITO_INCONSISTENTE'
          );
        }
      }
    }

    // Marcar como verificado o rechazado dentro de la misma transacción.
    const exito = await verificarAbono(idAbono, nuevoEstado, motivo, Usuario_id, connection);
    if (!exito) {
      const error = new Error('No se pudo verificar el abono');
      error.statusCode = 500;
      error.errorCode = 'UPDATE_FAILED';
      throw error;
    }

    // Si se aprobó, actualizar saldos
    if (nuevoEstado === 'pagado') {
      const montoCentavos = dineroEnCentavos(abono.monto);
      const nuevoTotalAbonado =
        (dineroEnCentavos(saldoPedido.total_abonado || 0) + montoCentavos) / 100;
      const nuevoSaldo = (dineroEnCentavos(saldoPedido.total) - dineroEnCentavos(nuevoTotalAbonado)) / 100;
      await actualizarSaldoPedido(abono.id_pedido, nuevoTotalAbonado, nuevoSaldo, connection);

      if (credito) {
        const nuevoSaldoCredito = (dineroEnCentavos(credito.saldo_pendiente) - montoCentavos) / 100;
        await actualizarSaldoCredito(credito.id, nuevoSaldoCredito, connection);
      }
    }

    await connection.commit();
    return await obtenerAbonoPorId(idAbono);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Listar abonos con filtros (HU-89, HU-90).
 * RF-CRE-15: Cliente solo ve sus abonos, Vendedor solo de sus clientes.
 */
async function listarAbonosService(filtros, rol, usuarioId) {
  if (rol === 'Cliente') {
    throw errorDominio(
      'No se pueden filtrar abonos por usuario hasta definir el vínculo usuario-cliente con el módulo 008',
      501,
      'CLIENTE_NO_VINCULADO'
    );
  } else if (rol === 'Vendedor') {
    filtros.vendedorId = usuarioId;
  } else if (rol !== 'Administrador') {
    const error = new Error('No tiene permiso para consultar los abonos');
    error.statusCode = 403;
    error.errorCode = 'ACCESS_DENIED';
    throw error;
  }
  return listarAbonos(filtros);
}

/**
 * Obtener detalle de un abono (HU-91).
 */
async function obtenerAbonoPorIdService(idAbono, rol, usuarioId) {
  if (!['Administrador', 'Vendedor', 'Cliente'].includes(rol)) {
    const error = new Error('No tiene permiso para consultar este abono');
    error.statusCode = 403;
    error.errorCode = 'ACCESS_DENIED';
    throw error;
  }
  if (rol === 'Cliente') {
    throw errorDominio(
      'No se puede validar la titularidad hasta definir el vínculo usuario-cliente con el módulo 008',
      501,
      'CLIENTE_NO_VINCULADO'
    );
  }
  const abono = await obtenerAbonoPorId(idAbono);
  if (!abono) return null;
  if (rol === 'Vendedor' && Number(abono.id_vendedor_asignado) !== Number(usuarioId)) return null;
  return abono;
}

/**
 * Anular un abono (HU-92).
 * Transacción: Abono.estado + Pedidos.saldo + Credito.saldo_pendiente.
 * RN-21: Anular un abono restituye saldos en misma transacción.
 */
async function anularAbonoService(idAbono, motivo_anulacion, Usuario_id, rol) {
  if (rol !== 'Administrador') {
    const error = new Error('Solo el Administrador puede anular abonos');
    error.statusCode = 403;
    error.errorCode = 'ACCESS_DENIED';
    throw error;
  }
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const abono = await obtenerAbonoPorId(idAbono, connection, true);
    if (!abono) {
      const error = new Error('Abono no encontrado');
      error.statusCode = 404;
      error.errorCode = 'ABONO_NO_ENCONTRADO';
      throw error;
    }

    if (abono.estado === 'anulado') {
      const error = new Error('El abono ya está anulado');
      error.statusCode = 409;
      error.errorCode = 'ABONO_YA_ANULADO';
      throw error;
    }

    if (abono.estado === 'pendiente') {
      // Anular pendiente: no afecta saldos (nunca se aplicaron)
      const exito = await anularAbono(idAbono, motivo_anulacion, Usuario_id, connection);
      if (!exito) {
        const error = new Error('No se pudo anular el abono');
        error.statusCode = 409;
        error.errorCode = 'ABONO_NO_ANULADO';
        throw error;
      }
      await connection.commit();
      return await obtenerAbonoPorId(idAbono);
    }

    // Anular pagado: restituir saldos
    const saldoPedido = await obtenerSaldoPedido(abono.id_pedido, connection, true);
    if (!saldoPedido) {
      const error = new Error('Pedido no encontrado');
      error.statusCode = 404;
      error.errorCode = 'PEDIDO_NO_ENCONTRADO';
      throw error;
    }
    const montoCentavos = dineroEnCentavos(abono.monto);
    const totalAbonadoCentavos = dineroEnCentavos(saldoPedido.total_abonado || 0);
    if (totalAbonadoCentavos < montoCentavos) {
      const error = new Error('El saldo abonado del pedido es inconsistente');
      error.statusCode = 409;
      error.errorCode = 'SALDO_PEDIDO_INCONSISTENTE';
      throw error;
    }
    const credito = saldoPedido.metodo_pago === 'credito'
      ? await obtenerCreditoPorId(abono.Credito_id, connection, true)
      : null;
    if (saldoPedido.metodo_pago === 'credito' && !credito) {
      throw errorDominio('No se encontró el crédito asociado al abono', 409, 'CREDITO_NO_ENCONTRADO');
    }

    const nuevoTotalAbonado = (totalAbonadoCentavos - montoCentavos) / 100;
    const nuevoSaldo = (dineroEnCentavos(saldoPedido.total) - dineroEnCentavos(nuevoTotalAbonado)) / 100;
    await actualizarSaldoPedido(abono.id_pedido, nuevoTotalAbonado, nuevoSaldo, connection);

    if (credito) {
      const nuevoSaldoCredito = (dineroEnCentavos(credito.saldo_pendiente) + montoCentavos) / 100;
      await actualizarSaldoCredito(credito.id, nuevoSaldoCredito, connection);
    }

    const exito = await anularAbono(idAbono, motivo_anulacion, Usuario_id, connection);
    if (!exito) {
      const error = new Error('No se pudo anular el abono');
      error.statusCode = 409;
      error.errorCode = 'ABONO_NO_ANULADO';
      throw error;
    }

    await connection.commit();
    return await obtenerAbonoPorId(idAbono);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Obtener abonos pendientes de verificación.
 */
async function obtenerAbonosPendientesService() {
  return obtenerAbonosPendientes();
}

module.exports = {
  registrarAbonoBodega,
  registrarAbonoCliente,
  verificarAbonoService,
  listarAbonosService,
  obtenerAbonoPorIdService,
  anularAbonoService,
  obtenerAbonosPendientesService
};
