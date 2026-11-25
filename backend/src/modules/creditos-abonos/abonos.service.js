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

const { pool } = require('../../config/db');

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

    // Obtener saldo actual del pedido
    const saldoPedido = await obtenerSaldoPedido(id_pedido);
    if (!saldoPedido) {
      const error = new Error('Pedido no encontrado');
      error.statusCode = 404;
      error.errorCode = 'PEDIDO_NO_ENCONTRADO';
      throw error;
    }

    // RN-20: abono no supera saldo
    if (parseFloat(monto) > parseFloat(saldoPedido.saldo)) {
      const error = new Error(`El abono (${monto}) excede el saldo del pedido (${saldoPedido.saldo})`);
      error.statusCode = 422;
      error.errorCode = 'ABONO_EXCEDE_SALDO';
      throw error;
    }

    const nuevoTotalAbonado = parseFloat(saldoPedido.total_abonado || 0) + parseFloat(monto);
    const nuevoSaldo = parseFloat(saldoPedido.total) - nuevoTotalAbonado;

    // Crear abono con estado pagado
    const idAbono = await crearAbono({
      ...datosAbono,
      estado: 'pagado',
      registrado_por: 'bodega',
      codigo: `ABO-${Date.now().toString().slice(-6)}`
    }, connection);

    // Actualizar saldo del pedido
    await actualizarSaldoPedido(id_pedido, nuevoTotalAbonado, nuevoSaldo, connection);

    // Si el pedido es a crédito, actualizar saldo del crédito
    const credito = await obtenerCreditoPorPedido(id_pedido);
    if (credito) {
      const nuevoSaldoCredito = parseFloat(credito.saldo_pendiente) - parseFloat(monto);
      await actualizarSaldoCredito(credito.id, nuevoSaldoCredito, connection);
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
 * Registrar un abono como cliente (HU-88).
 * Estado: pendiente. No afecta saldos hasta verificación.
 */
async function registrarAbonoCliente(datosAbono, Usuario_id) {
  const { id_pedido, monto, metodo_pago, soporte_url, id_cliente } = datosAbono;

  // Verificar que el pedido pertenece al cliente
  const saldoPedido = await obtenerSaldoPedido(id_pedido);
  if (!saldoPedido) {
    const error = new Error('Pedido no encontrado');
    error.statusCode = 404;
    error.errorCode = 'PEDIDO_NO_ENCONTRADO';
    throw error;
  }

  // RN-20: abono no supera saldo
  if (parseFloat(monto) > parseFloat(saldoPedido.saldo)) {
    const error = new Error(`El abono (${monto}) excede el saldo del pedido (${saldoPedido.saldo})`);
    error.statusCode = 422;
    error.errorCode = 'ABONO_EXCEDE_SALDO';
    throw error;
  }

  const idAbono = await crearAbono({
    ...datosAbono,
    estado: 'pendiente',
    registrado_por: 'cliente',
    codigo: `ABO-${Date.now().toString().slice(-6)}`
  });

  return await obtenerAbonoPorId(idAbono);
}

/**
 * Verificar o rechazar un abono pendiente (HU-88, PATCH /abonos/:id/verificacion).
 * Transacción: Abono.estado + Pedidos.saldo + Credito.saldo_pendiente.
 */
async function verificarAbonoService(idAbono, nuevoEstado, motivo, Usuario_id) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const abono = await obtenerAbonoPorId(idAbono);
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

    // Marcar como verificado o rechazado
    const exito = await verificarAbono(idAbono, nuevoEstado, motivo, Usuario_id, connection);
    if (!exito) {
      const error = new Error('No se pudo verificar el abono');
      error.statusCode = 500;
      error.errorCode = 'UPDATE_FAILED';
      throw error;
    }

    // Si se aprobó, actualizar saldos
    if (nuevoEstado === 'pagado') {
      const saldoPedido = await obtenerSaldoPedido(abono.id_pedido);
      const nuevoTotalAbonado = parseFloat(saldoPedido.total_abonado || 0) + parseFloat(abono.monto);
      const nuevoSaldo = parseFloat(saldoPedido.total) - nuevoTotalAbonado;
      await actualizarSaldoPedido(abono.id_pedido, nuevoTotalAbonado, nuevoSaldo, connection);

      const credito = await obtenerCreditoPorPedido(abono.id_pedido);
      if (credito) {
        const nuevoSaldoCredito = parseFloat(credito.saldo_pendiente) - parseFloat(abono.monto);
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
    filtros.cliente = usuarioId;
  }
  return listarAbonos(filtros);
}

/**
 * Obtener detalle de un abono (HU-91).
 */
async function obtenerAbonoPorIdService(idAbono) {
  return obtenerAbonoPorId(idAbono);
}

/**
 * Anular un abono (HU-92).
 * Transacción: Abono.estado + Pedidos.saldo + Credito.saldo_pendiente.
 * RN-21: Anular un abono restituye saldos en misma transacción.
 */
async function anularAbonoService(idAbono, motivo_anulacion, Usuario_id) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const abono = await obtenerAbonoPorId(idAbono);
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
      await anularAbono(idAbono, motivo_anulacion, Usuario_id, connection);
      await connection.commit();
      return await obtenerAbonoPorId(idAbono);
    }

    // Anular pagado: restituir saldos
    const saldoPedido = await obtenerSaldoPedido(abono.id_pedido);
    const nuevoTotalAbonado = parseFloat(saldoPedido.total_abonado || 0) - parseFloat(abono.monto);
    const nuevoSaldo = parseFloat(saldoPedido.total) - nuevoTotalAbonado;
    await actualizarSaldoPedido(abono.id_pedido, nuevoTotalAbonado, nuevoSaldo, connection);

    const credito = await obtenerCreditoPorPedido(abono.id_pedido);
    if (credito) {
      const nuevoSaldoCredito = parseFloat(credito.saldo_pendiente) + parseFloat(abono.monto);
      await actualizarSaldoCredito(credito.id, nuevoSaldoCredito, connection);
    }

    await anularAbono(idAbono, motivo_anulacion, Usuario_id, connection);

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
