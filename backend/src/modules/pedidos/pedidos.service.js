/**
 * Servicio de Pedidos
 * Reglas de negocio RN-14, RN-15, RN-16, RN-17.
 * Orquesta transacciones entre repositorios.
 */

const {
  crearPedidoConDetalles,
  obtenerPedidoPorId,
  listarPedidos,
  obtenerPedidosDeCliente,
  actualizarEstadoPedido,
  anularPedido,
  registrarEnvio,
  obtenerPedidosVencidos,
  obtenerPedidosPorVencer,
  obtenerStockDisponible,
  reservarStock,
  liberarStock,
  registrarMovimientoInventario,
  obtenerInventarioIdPorProducto
} = require('./pedidos.repository');

const { generarCodigo } = require('../../utils/codigo');

/**
 * Contrato de integración con el módulo 010 (Créditos y abonos).
 * Mientras el módulo 010 esté disponible en este mismo monolito, se usan sus
 * repositorios directamente. En el futuro (si se separan servicios) este es el
 * punto de conexión a documentar con el equipo de 010.
 */
const {
  obtenerCreditoActivoPorCliente
} = require('../creditos-abonos/creditos.repository');

const { actualizarSaldoCredito } = require('../creditos-abonos/abonos.repository');

/**
 * Crear un pedido (HU-67, HU-68).
 * Transacción: Pedido + Detalle + stock_reservado.
 * RN-14: reservar stock; producto repetido actualiza cantidad; no separar más que disponible.
 * RN-17: pedidos a crédito suman al saldo del crédito y no tienen vencimiento 24h.
 */
async function crearPedido({ Clientes_id, Usuario_id, metodo_pago, subtotal, iva, total,
  requiere_envio = false, observaciones, detalles }) {
  const pool = require('../../config/db').pool;
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const detallesPorProducto = new Map();
    for (const detalle of detalles) {
      const existente = detallesPorProducto.get(Number(detalle.Producto_id));
      if (existente) {
        existente.cantidad += Number(detalle.cantidad);
        existente.precio_total = existente.cantidad * Number(existente.precio_unitario);
      } else {
        detallesPorProducto.set(Number(detalle.Producto_id), {
          ...detalle,
          cantidad: Number(detalle.cantidad),
          precio_unitario: Number(detalle.precio_unitario),
          precio_total: Number(detalle.precio_unitario) * Number(detalle.cantidad)
        });
      }
    }
    const detallesNormalizados = Array.from(detallesPorProducto.values());

    // Validar stock disponible para cada producto (RN-14)
    for (const detalle of detallesNormalizados) {
      const stock = await obtenerStockDisponible(detalle.Producto_id, connection, true);
      if (!stock) {
        const error = new Error(`Producto ${detalle.Producto_id} no tiene inventario`);
        error.statusCode = 400;
        error.errorCode = 'PRODUCTO_SIN_INVENTARIO';
        throw error;
      }
      if (stock.stock_disponible < detalle.cantidad) {
        const error = new Error(
          `Stock insuficiente para producto ${detalle.Producto_id}. Disponible: ${stock.stock_disponible}`
        );
        error.statusCode = 409;
        error.errorCode = 'STOCK_INSUFICIENTE';
        throw error;
      }
    }

    // Validar cupo de crédito si metodo_pago es credito (RF-PED-03, RN-17)
    let creditoActivo = null;
    if (metodo_pago === 'credito') {
      creditoActivo = await obtenerCreditoActivoPorCliente(Clientes_id, connection, true);
      if (!creditoActivo) {
        const error = new Error(`El cliente ${Clientes_id} no tiene un crédito habilitado`);
        error.statusCode = 409;
        error.errorCode = 'CREDITO_NO_HABILITADO';
        throw error;
      }
      const cupoDisponible = parseFloat(creditoActivo.cupo_maximo) - parseFloat(creditoActivo.saldo_pendiente);
      if (cupoDisponible < parseFloat(total)) {
        const error = new Error(`Cupo de crédito insuficiente. Disponible: ${cupoDisponible}, requerido: ${total}`);
        error.statusCode = 409;
        error.errorCode = 'CUPO_INSUFICIENTE';
        throw error;
      }
    }

    // Crear pedido y detalles
    const idPedido = await crearPedidoConDetalles({
      Clientes_id, Usuario_id, metodo_pago, subtotal, iva, total, requiere_envio,
      observaciones, detalles: detallesNormalizados
    }, connection);

    // Si es a crédito, cargar el total al saldo del crédito en la misma transacción (RN-17)
    if (creditoActivo) {
      const nuevoSaldoCredito = parseFloat(creditoActivo.saldo_pendiente) + parseFloat(total);
      await actualizarSaldoCredito(creditoActivo.id, nuevoSaldoCredito, connection);
    }

    // Registrar movimientos de inventario (reserva)
    for (const detalle of detallesNormalizados) {
      const invId = await obtenerInventarioIdPorProducto(detalle.Producto_id, connection);
      if (invId) {
        await registrarMovimientoInventario(
          invId, 'separacion', detalle.cantidad,
          `Reserva para pedido PED-${String(idPedido).padStart(6, '0')}`,
          Usuario_id, connection
        );
      }
    }

    await connection.commit();

    return await obtenerPedidoPorId(idPedido);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Agregar productos a un pedido (HU-69).
 * Solo pedidos pendientes o en preparación (RN-16).
 * Transacción: Detalle + stock_reservado.
 */
async function agregarProductosPedido(idPedido, productos, Usuario_id) {
  const pool = require('../../config/db').pool;
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const pedido = await obtenerPedidoPorId(idPedido, connection, true);
    if (!pedido) {
      const error = new Error('Pedido no encontrado');
      error.statusCode = 404;
      error.errorCode = 'PEDIDO_NO_ENCONTRADO';
      throw error;
    }

    if (!['pendiente', 'preparando'].includes(pedido.estado)) {
      const error = new Error(
        `No se pueden agregar productos a un pedido en estado ${pedido.estado}`
      );
      error.statusCode = 409;
      error.errorCode = 'ESTADO_NO_PERMITIDO';
      throw error;
    }

    const detallesExistentes = {};
    for (const d of pedido.detalles) {
      detallesExistentes[d.Producto_id] = d;
    }

    for (const producto of productos) {
      const { Producto_id, cantidad } = producto;
      // El precio unitario se recibe del cliente (calculado por el módulo 005 según tipo de cliente).
      const precioUnitario = producto.precio_unitario;

      if (detallesExistentes[Producto_id]) {
        // Actualizar cantidad existente (RN-14): no se duplica, se suma la cantidad
        const detalleExistente = detallesExistentes[Producto_id];
        const nuevaCantidad = detalleExistente.cantidad + cantidad;

        // Validar disponibilidad para las unidades adicionales (RN-14)
        const stock = await obtenerStockDisponible(Producto_id, connection, true);
        if (!stock || stock.stock_disponible < cantidad) {
          const error = new Error(`Stock insuficiente para producto ${Producto_id}. Disponible: ${stock ? stock.stock_disponible : 0}`);
          error.statusCode = 409;
          error.errorCode = 'STOCK_INSUFICIENTE';
          throw error;
        }

        await connection.query(
          `UPDATE Detalle_pedido SET cantidad = ?, precio_total = ? WHERE Pedidos_id = ? AND Producto_id = ?`,
          [nuevaCantidad, nuevaCantidad * detalleExistente.precio_unitario, idPedido, Producto_id]
        );
        detalleExistente.cantidad = nuevaCantidad;

        // Incrementar reserva por las unidades adicionales (stock_reservado += cantidad)
        if (!await reservarStock(Producto_id, cantidad, connection)) {
          const error = new Error(`Stock insuficiente para producto ${Producto_id}`);
          error.statusCode = 409;
          error.errorCode = 'STOCK_INSUFICIENTE';
          throw error;
        }
      } else {
        // Nuevo producto en el pedido
        const stock = await obtenerStockDisponible(Producto_id, connection, true);
        if (!stock || stock.stock_disponible < cantidad) {
          const error = new Error(`Stock insuficiente para producto ${Producto_id}. Disponible: ${stock ? stock.stock_disponible : 0}`);
          error.statusCode = 409;
          error.errorCode = 'STOCK_INSUFICIENTE';
          throw error;
        }

        await connection.query(
          `INSERT INTO Detalle_pedido (Producto_id, cantidad, precio_unitario, precio_total, Pedidos_id)
           VALUES (?, ?, ?, ?, ?)`,
          [Producto_id, cantidad, precioUnitario, precioUnitario * cantidad, idPedido]
        );

        // Reservar las unidades (stock_reservado += cantidad)
        if (!await reservarStock(Producto_id, cantidad, connection)) {
          const error = new Error(`Stock insuficiente para producto ${Producto_id}`);
          error.statusCode = 409;
          error.errorCode = 'STOCK_INSUFICIENTE';
          throw error;
        }
      }
      if (!detallesExistentes[Producto_id]) {
        detallesExistentes[Producto_id] = { Producto_id, cantidad, precio_unitario: precioUnitario };
      }

      // Registrar movimiento de inventario (separación)
      const invId = await obtenerInventarioIdPorProducto(Producto_id, connection);
      if (invId) {
        await registrarMovimientoInventario(
          invId, 'separacion', cantidad,
          `Adición al pedido ${pedido.codigo || idPedido}`,
          Usuario_id, connection
        );
      }
    }

    // Recalcular totales del pedido a partir de los detalles finales (evita doble conteo)
    const [detallesFinales] = await connection.query(
      `SELECT precio_total FROM Detalle_pedido WHERE Pedidos_id = ?`, [idPedido]
    );
    let nuevoSubtotal = 0;
    for (const d of detallesFinales) {
      nuevoSubtotal += parseFloat(d.precio_total || 0);
    }
    const nuevoIva = Math.round(nuevoSubtotal * 0.19 * 100) / 100; // IVA 19% pendiente TBD-04
    const nuevoTotal = nuevoSubtotal + nuevoIva;

    await connection.query(
      `UPDATE Pedidos SET subtotal = ?, iva = ?, total = ?, saldo = ?, fecha_actualizacion = NOW() WHERE id = ?`,
      [nuevoSubtotal, nuevoIva, nuevoTotal, nuevoTotal, idPedido]
    );

    await connection.commit();
    return await obtenerPedidoPorId(idPedido);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Quitar un producto del pedido (HU-70).
 * Solo pedidos pendientes o en preparación (RN-16).
 * Transacción: Detalle + stock_reservado liberación.
 */
async function quitarProductoPedido(idPedido, idProducto, Usuario_id) {
  const pool = require('../../config/db').pool;
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const pedido = await obtenerPedidoPorId(idPedido, connection, true);
    if (!pedido) {
      const error = new Error('Pedido no encontrado');
      error.statusCode = 404;
      error.errorCode = 'PEDIDO_NO_ENCONTRADO';
      throw error;
    }

    if (!['pendiente', 'preparando'].includes(pedido.estado)) {
      const error = new Error(
        `No se pueden quitar productos de un pedido en estado ${pedido.estado}`
      );
      error.statusCode = 409;
      error.errorCode = 'ESTADO_NO_PERMITIDO';
      throw error;
    }

    const detalle = pedido.detalles.find(d => d.Producto_id == idProducto);
    if (!detalle) {
      const error = new Error('Producto no encontrado en el pedido');
      error.statusCode = 404;
      error.errorCode = 'PRODUCTO_NO_EN_PEDIDO';
      throw error;
    }

    await connection.query(
      `DELETE FROM Detalle_pedido WHERE Pedidos_id = ? AND Producto_id = ?`,
      [idPedido, idProducto]
    );

    // Liberar stock_reservado
    if (!await liberarStock(idProducto, detalle.cantidad, connection)) {
      const error = new Error(`La reserva de stock del producto ${idProducto} es inconsistente`);
      error.statusCode = 409;
      error.errorCode = 'RESERVA_INCONSISTENTE';
      throw error;
    }
    const invId = await obtenerInventarioIdPorProducto(idProducto, connection);
    if (invId) {
      await registrarMovimientoInventario(
        invId, 'liberacion', detalle.cantidad,
        `Liberación por quitar producto del pedido ${pedido.codigo || idPedido}`,
        Usuario_id, connection
      );
    }

    // Recalcular totales
    const [detallesRestantes] = await connection.query(
      `SELECT precio_total FROM Detalle_pedido WHERE Pedidos_id = ?`, [idPedido]
    );
    let nuevoSubtotal = 0;
    for (const d of detallesRestantes) nuevoSubtotal += parseFloat(d.precio_total);
    const nuevoIva = Math.round(nuevoSubtotal * 0.19 * 100) / 100;
    const nuevoTotal = nuevoSubtotal + nuevoIva;

    await connection.query(
      `UPDATE Pedidos SET subtotal = ?, iva = ?, total = ?, saldo = ?, fecha_actualizacion = NOW() WHERE id = ?`,
      [nuevoSubtotal, nuevoIva, nuevoTotal, nuevoTotal, idPedido]
    );

    await connection.commit();
    return await obtenerPedidoPorId(idPedido);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Cambiar el estado del pedido (HU-71).
 * Transición: pendiente → confirmado → preparando → entregado/enviado.
 * RN-12: impedir entregar/enviar si saldo pendiente sin crédito.
 * RN-15: vencimiento 24h al confirmar sin crédito.
 */
async function cambiarEstadoPedido(idPedido, nuevoEstado, Usuario_id, datosAdicionales = {}) {
  const pool = require('../../config/db').pool;
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const pedido = await obtenerPedidoPorId(idPedido, connection, true);
    if (!pedido) {
      const error = new Error('Pedido no encontrado');
      error.statusCode = 404;
      error.errorCode = 'PEDIDO_NO_ENCONTRADO';
      throw error;
    }

    const transicionesValidas = {
      pendiente: ['confirmado', 'anulado'],
      confirmado: ['preparando', 'anulado'],
      preparando: ['entregado', 'enviado', 'anulado'],
      entregado: [],
      enviado: [],
      anulado: []
    };

    if (!transicionesValidas[pedido.estado].includes(nuevoEstado)) {
      const error = new Error(
        `Transición no válida: ${pedido.estado} → ${nuevoEstado}`
      );
      error.statusCode = 409;
      error.errorCode = 'TRANSICION_NO_VALIDA';
      throw error;
    }

    // RN-12: impedir entregar/enviar si saldo pendiente sin crédito
    if (['entregado', 'enviado'].includes(nuevoEstado)) {
      if (pedido.metodo_pago !== 'credito' && pedido.saldo > 0) {
        const error = new Error('No se puede entregar/enviar: pedido sin pagar y sin crédito');
        error.statusCode = 409;
        error.errorCode = 'SALDO_PENDIENTE';
        throw error;
      }
    }

    const datosActualizar = { ...datosAdicionales };

    // RN-15: al confirmar, fijar vencimiento 24h si no es crédito
    if (nuevoEstado === 'confirmado' && pedido.metodo_pago !== 'credito') {
      datosActualizar.fecha_confirmacion = new Date();
      const vence = new Date();
      vence.setHours(vence.getHours() + 24);
      datosActualizar.fecha_vencimiento = vence;
    }

    // Descontar stock físico y liberar reserva al entregar/enviar
    if (['entregado', 'enviado'].includes(nuevoEstado)) {
      for (const detalle of pedido.detalles) {
        const invId = await obtenerInventarioIdPorProducto(detalle.Producto_id, connection);
        if (!invId) {
          const error = new Error(`Producto ${detalle.Producto_id} no tiene inventario`);
          error.statusCode = 409;
          error.errorCode = 'PRODUCTO_SIN_INVENTARIO';
          throw error;
        }
        const [descuento] = await connection.query(
          `UPDATE Inventario SET cantidad = cantidad - ?, fecha_actualizacion = NOW()
           WHERE id = ? AND cantidad >= ?`,
          [detalle.cantidad, invId, detalle.cantidad]
        );
        if (descuento.affectedRows !== 1 || !await liberarStock(detalle.Producto_id, detalle.cantidad, connection)) {
          const error = new Error(`Existencia o reserva insuficiente para producto ${detalle.Producto_id}`);
          error.statusCode = 409;
          error.errorCode = 'STOCK_INSUFICIENTE';
          throw error;
        }
        await registrarMovimientoInventario(
          invId, 'salida', detalle.cantidad,
          `Despacho del pedido ${pedido.codigo || idPedido}`,
          Usuario_id, connection
        );
      }
    }

    const exito = await actualizarEstadoPedido(idPedido, nuevoEstado, datosActualizar, connection);
    if (!exito) {
      const error = new Error('No se pudo actualizar el estado');
      error.statusCode = 500;
      error.errorCode = 'UPDATE_FAILED';
      throw error;
    }

    await connection.commit();
    return await obtenerPedidoPorId(idPedido);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Anular un pedido (HU-75).
 * Solo pedidos no entregados (RF-PED-18).
 * Transacción: Pedido anulado + stock_reservado devolución.
 */
async function anularPedidoService(idPedido, motivo_anulacion, Usuario_id) {
  const pool = require('../../config/db').pool;
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const pedido = await obtenerPedidoPorId(idPedido, connection, true);
    if (!pedido) {
      const error = new Error('Pedido no encontrado');
      error.statusCode = 404;
      error.errorCode = 'PEDIDO_NO_ENCONTRADO';
      throw error;
    }

    if (['entregado', 'enviado', 'anulado'].includes(pedido.estado)) {
      const error = new Error(
        `No se puede anular un pedido en estado ${pedido.estado}`
      );
      error.statusCode = 409;
      error.errorCode = 'ANULACION_NO_PERMITIDA';
      throw error;
    }

    if (Number(pedido.total_abonado || 0) > 0) {
      const error = new Error('La devolución de abonos al anular pedidos requiere una regla aprobada');
      error.statusCode = 409;
      error.errorCode = 'DEVOLUCION_ABONOS_PENDIENTE';
      throw error;
    }

    if (pedido.metodo_pago === 'credito') {
      const credito = await obtenerCreditoActivoPorCliente(pedido.Clientes_id, connection, true);
      const saldoCreditoCentavos = Math.round(Number(credito && credito.saldo_pendiente) * 100);
      const totalPedidoCentavos = Math.round(Number(pedido.total) * 100);
      if (!credito || !Number.isFinite(saldoCreditoCentavos) ||
          !Number.isFinite(totalPedidoCentavos) || saldoCreditoCentavos < totalPedidoCentavos) {
        const error = new Error('No se pudo reconciliar el saldo del crédito asociado al pedido');
        error.statusCode = 409;
        error.errorCode = 'SALDO_CREDITO_INCONSISTENTE';
        throw error;
      }
      await actualizarSaldoCredito(
        credito.id,
        (saldoCreditoCentavos - totalPedidoCentavos) / 100,
        connection
      );
    }

    await anularPedido(idPedido, motivo_anulacion, connection);

    // anularPedido libera la reserva en esta misma transacción.
    for (const detalle of pedido.detalles) {
      const invId = await obtenerInventarioIdPorProducto(detalle.Producto_id, connection);
      if (invId) {
        await registrarMovimientoInventario(
          invId, 'liberacion', detalle.cantidad,
          `Anulación del pedido ${pedido.codigo || idPedido}: ${motivo_anulacion}`,
          Usuario_id, connection
        );
      }
    }

    await connection.commit();
    return await obtenerPedidoPorId(idPedido);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Registrar envío por transportadora (HU-78).
 */
async function registrarEnvioPedido(idPedido, transportadora, numero_guia, Usuario_id) {
  const pool = require('../../config/db').pool;
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const pedido = await obtenerPedidoPorId(idPedido, connection, true);
    if (!pedido) {
      const error = new Error('Pedido no encontrado');
      error.statusCode = 404;
      error.errorCode = 'PEDIDO_NO_ENCONTRADO';
      throw error;
    }

    if (pedido.metodo_pago !== 'credito' && pedido.saldo > 0) {
      const error = new Error('No se puede enviar: saldo pendiente sin pagar');
      error.statusCode = 409;
      error.errorCode = 'SALDO_PENDIENTE';
      throw error;
    }

    if (pedido.estado !== 'preparando') {
      const error = new Error(`No se puede registrar un envío desde el estado ${pedido.estado}`);
      error.statusCode = 409;
      error.errorCode = 'ESTADO_NO_PERMITIDO';
      throw error;
    }

    for (const detalle of pedido.detalles) {
      const invId = await obtenerInventarioIdPorProducto(detalle.Producto_id, connection);
      if (!invId) {
        const error = new Error(`Producto ${detalle.Producto_id} no tiene inventario`);
        error.statusCode = 409;
        error.errorCode = 'PRODUCTO_SIN_INVENTARIO';
        throw error;
      }
      const [descuento] = await connection.query(
        `UPDATE Inventario SET cantidad = cantidad - ?, fecha_actualizacion = NOW()
         WHERE id = ? AND cantidad >= ?`,
        [detalle.cantidad, invId, detalle.cantidad]
      );
      if (descuento.affectedRows !== 1 || !await liberarStock(detalle.Producto_id, detalle.cantidad, connection)) {
        const error = new Error(`Existencia o reserva insuficiente para producto ${detalle.Producto_id}`);
        error.statusCode = 409;
        error.errorCode = 'STOCK_INSUFICIENTE';
        throw error;
      }
      await registrarMovimientoInventario(
        invId, 'salida', detalle.cantidad,
        `Despacho del pedido ${pedido.codigo || idPedido}`,
        Usuario_id, connection
      );
    }

    const exito = await registrarEnvio(idPedido, transportadora, numero_guia, true, connection);
    if (!exito) {
      const error = new Error('No se pudo registrar el envío');
      error.statusCode = 500;
      error.errorCode = 'UPDATE_FAILED';
      throw error;
    }

    // Cambiar estado a enviado
    await actualizarEstadoPedido(idPedido, 'enviado', {}, connection);

    await connection.commit();
    return await obtenerPedidoPorId(idPedido);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Listar pedidos (HU-72).
 */
async function listarPedidosService(filtros) {
  return listarPedidos(filtros);
}

/**
 * Obtener pedidos de un cliente (HU-72, RF-PED-15).
 */
async function obtenerPedidosDeClienteService(idCliente, filtros) {
  return obtenerPedidosDeCliente(idCliente, filtros);
}

/**
 * Obtener detalle de un pedido (HU-74).
 */
async function obtenerPedidoPorIdService(idPedido) {
  return obtenerPedidoPorId(idPedido);
}

/**
 * Obtener pedidos vencidos para anulación automática (HU-77).
 * Tarea programada cada 5 minutos.
 */
async function obtenerPedidosVencidosService() {
  return obtenerPedidosVencidos();
}

/**
 * Anular pedido vencido automáticamente (HU-77, T77-2, T77-3).
 */
async function anularPedidoVencido(idPedido, Usuario_id) {
  return anularPedidoService(idPedido, 'Vencido sin pago', Usuario_id);
}

/**
 * Obtener pedidos por vencer (alerta HU-77, T77-5).
 */
async function obtenerPedidosPorVencerService(horas = 2) {
  return obtenerPedidosPorVencer(horas);
}

/**
 * Buscar pedidos (HU-73).
 */
async function buscarPedidosService(filtros) {
  return listarPedidos(filtros);
}

module.exports = {
  crearPedido,
  agregarProductosPedido,
  quitarProductoPedido,
  cambiarEstadoPedido,
  anularPedidoService,
  registrarEnvioPedido,
  listarPedidosService,
  obtenerPedidosDeClienteService,
  obtenerPedidoPorIdService,
  obtenerPedidosVencidosService,
  anularPedidoVencido,
  obtenerPedidosPorVencerService,
  buscarPedidosService
};
