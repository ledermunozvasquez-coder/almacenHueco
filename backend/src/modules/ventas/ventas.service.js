/**
 * Servicio de Ventas
 * Reglas de negocio RN-22, RN-23.
 * Orquesta transacciones entre repositorios.
 */

const {
  crearVenta,
  agregarProductoVenta,
  quitarProductoVenta,
  obtenerVentaPorId,
  obtenerVentaPorPedido,
  listarVentas,
  confirmarVenta,
  anularVenta,
  obtenerVentasParaIndicadores,
  obtenerVentasPorCategoria,
  obtenerInventarioIdPorProducto,
  obtenerStockDisponible,
  descontarStockVenta,
  devolverStockVenta,
  liberarReservaPedido,
  restaurarReservaPedido
} = require('./ventas.repository');

// Integración con módulo 009 (pedidos): leer el pedido y sus detalles para facturar.
// Contrato: pedidos.repository.obtenerPedidoPorId(id) devuelve { id, codigo, Clientes_id,
// metodo_pago, subtotal, iva, total, saldo, estado, detalles: [...] }.
const { obtenerPedidoPorId: obtenerPedidoParaFacturacion } = require('../pedidos/pedidos.repository');

const { pool } = require('../../config/db');

/**
 * Crear una venta (HU-95).
 * RN-22: Precio según tipo de cliente, IVA calculado por servidor.
 * RN-23: Solo productos en venta en proceso.
 */
async function crearVentaService(datosVenta, idVendedor) {
  const {
    Clientes_id, metodo_pago, subtotal, iva, total,
    productos, id_pedido, Metodos_de_pago_id, Credito_id
  } = datosVenta;

  if (!Clientes_id) {
    const error = new Error('Cliente es requerido');
    error.statusCode = 422;
    error.errorCode = 'CLIENTE_REQUERIDO';
    throw error;
  }

  if (!productos || productos.length === 0) {
    const error = new Error('Al menos un producto es requerido');
    error.statusCode = 422;
    error.errorCode = 'PRODUCTOS_REQUERIDOS';
    throw error;
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const idVenta = await crearVenta({
      Clientes_id,
      id_vendedor: idVendedor,
      metodo_pago,
      subtotal,
      iva,
      total,
      id_pedido: id_pedido || null,
      Metodos_de_pago_id,
      Credito_id,
      tipo_transaccion: metodo_pago
    }, connection);

    for (const producto of productos) {
      await agregarProductoVenta(idVenta, {
        Producto_id: producto.Producto_id,
        cantidad: producto.cantidad,
        precio_unitario: producto.precio_unitario
      }, idVendedor, connection);
    }

    await connection.commit();
    return await obtenerVentaPorId(idVenta);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Agregar productos a una venta (HU-96).
 */
async function agregarProductosVentaService(idVenta, productos, idVendedor) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const venta = await obtenerVentaPorId(idVenta, connection, true);
    if (!venta) {
      const error = new Error('Venta no encontrada');
      error.statusCode = 404;
      error.errorCode = 'VENTA_NO_ENCONTRADA';
      throw error;
    }
    if (venta.estado !== 'en_proceso') {
      const error = new Error(`No se pueden agregar productos a una venta en estado ${venta.estado}`);
      error.statusCode = 409;
      error.errorCode = 'ESTADO_NO_PERMITIDO';
      throw error;
    }
    for (const producto of productos) {
      await agregarProductoVenta(idVenta, producto, idVendedor, connection);
    }
    await connection.commit();
    return await obtenerVentaPorId(idVenta);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Quitar productos de una venta (HU-97).
 */
async function quitarProductosVentaService(idVenta, idProducto) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const venta = await obtenerVentaPorId(idVenta, connection, true);
    if (!venta) {
      const error = new Error('Venta no encontrada');
      error.statusCode = 404;
      error.errorCode = 'VENTA_NO_ENCONTRADA';
      throw error;
    }
    if (venta.estado !== 'en_proceso') {
      const error = new Error(`No se pueden quitar productos de una venta en estado ${venta.estado}`);
      error.statusCode = 409;
      error.errorCode = 'ESTADO_NO_PERMITIDO';
      throw error;
    }
    await quitarProductoVenta(idVenta, idProducto, connection);
    await connection.commit();
    return await obtenerVentaPorId(idVenta);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Confirmar una venta (HU-95).
 * RN-23: Al confirmar se descuentan existencias.
 */
async function confirmarVentaService(idVenta, idVendedor) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const venta = await obtenerVentaPorId(idVenta, connection, true);
    if (!venta) {
      const error = new Error('Venta no encontrada');
      error.statusCode = 404;
      error.errorCode = 'VENTA_NO_ENCONTRADA';
      throw error;
    }

    if (venta.estado !== 'en_proceso') {
      const error = new Error(`La venta ya está en estado ${venta.estado}`);
      error.statusCode = 409;
      error.errorCode = 'ESTADO_NO_PERMITIDO';
      throw error;
    }

    // Validar disponibilidad de cada producto antes de descontar (RNF-SAF-01)
    for (const detalle of venta.detalles) {
      const stock = await obtenerStockDisponible(detalle.Producto_id, connection, true);
      if (!stock) {
        const error = new Error(`Producto ${detalle.Producto_id} no tiene inventario`);
        error.statusCode = 400;
        error.errorCode = 'PRODUCTO_SIN_INVENTARIO';
        throw error;
      }
      const disponible = Number(stock.stock_disponible);
      if (disponible < detalle.cantidad) {
        const error = new Error(
          `Stock insuficiente para producto ${detalle.Producto_id}. Disponible: ${disponible}`
        );
        error.statusCode = 409;
        error.errorCode = 'STOCK_INSUFICIENTE';
        throw error;
      }
    }

    // Descontar existencias (una sola vez) y registrar movimientos
    for (const detalle of venta.detalles) {
      const stock = await obtenerStockDisponible(detalle.Producto_id, connection, true);
      const descontado = await descontarStockVenta(
        stock.id, detalle.cantidad,
        `Despacho de venta ${venta.codigo || idVenta}`,
        idVendedor,
        connection
      );
      if (!descontado) {
        const error = new Error(`Stock insuficiente para producto ${detalle.Producto_id}`);
        error.statusCode = 409;
        error.errorCode = 'STOCK_INSUFICIENTE';
        throw error;
      }
    }

    const exito = await confirmarVenta(idVenta, idVendedor, connection);
    if (!exito) {
      const error = new Error('No se pudo confirmar la venta');
      error.statusCode = 500;
      error.errorCode = 'UPDATE_FAILED';
      throw error;
    }

    await connection.commit();
    return await obtenerVentaPorId(idVenta);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Anular una venta (HU-101).
 * RN-23: Al anular se devuelven las existencias.
 */
async function anularVentaService(idVenta, motivo, idUsuario) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const venta = await obtenerVentaPorId(idVenta, connection, true);
    if (!venta) {
      const error = new Error('Venta no encontrada');
      error.statusCode = 404;
      error.errorCode = 'VENTA_NO_ENCONTRADA';
      throw error;
    }

    if (venta.estado === 'anulada') {
      const error = new Error('La venta ya está anulada');
      error.statusCode = 409;
      error.errorCode = 'VENTA_YA_ANULADA';
      throw error;
    }

    if (!['confirmada', 'en_proceso'].includes(venta.estado)) {
      const error = new Error(`No se puede anular una venta en estado ${venta.estado}`);
      error.statusCode = 409;
      error.errorCode = 'ESTADO_NO_PERMITIDO';
      throw error;
    }

    if (venta.estado === 'confirmada') {
      for (const detalle of venta.detalles) {
        const invId = await obtenerInventarioIdPorProducto(detalle.Producto_id, connection);
        if (!invId) {
          const error = new Error(`Producto ${detalle.Producto_id} no tiene inventario`);
          error.statusCode = 409;
          error.errorCode = 'PRODUCTO_SIN_INVENTARIO';
          throw error;
        }
        await devolverStockVenta(
          invId, detalle.cantidad,
          `Anulación de venta ${venta.codigo || idVenta}: ${motivo}`,
          idUsuario,
          connection
        );
        if (venta.id_pedido) {
          const pedido = await obtenerPedidoParaFacturacion(venta.id_pedido, connection, true);
          if (pedido && !['entregado', 'enviado'].includes(pedido.estado)) {
            const reservado = await restaurarReservaPedido(detalle.Producto_id, detalle.cantidad, connection);
            if (!reservado) {
              const error = new Error(`No se pudo restaurar la reserva del producto ${detalle.Producto_id}`);
              error.statusCode = 409;
              error.errorCode = 'RESERVA_INCONSISTENTE';
              throw error;
            }
          }
        }
      }
    }

    const exito = await anularVenta(idVenta, motivo, idUsuario, connection);
    if (!exito) {
      const error = new Error('No se pudo anular la venta');
      error.statusCode = 500;
      error.errorCode = 'UPDATE_FAILED';
      throw error;
    }

    await connection.commit();
    return await obtenerVentaPorId(idVenta);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Listar ventas (HU-98, HU-99).
 */
async function listarVentasService(filtros) {
  return listarVentas(filtros);
}

async function obtenerVentaPorIdService(idVenta) {
  return obtenerVentaPorId(idVenta);
}

/**
 * Facturar un pedido (HU-103).
 * Convierte un pedido pagado o a crédito en venta confirmada.
 *
 * Validaciones (RF-VEN-12, RF-VEN-13):
 *   - El pedido debe existir y no estar anulado.
 *   - Solo se factura si está pagado (saldo = 0) o es a crédito (metodo_pago = 'credito').
 *   - Impedir facturar pedidos con saldo pendiente que no sean a crédito.
 *
 * Inventario (evitar doble descuento):
 *   - Si el pedido ya fue entregado/enviado, su stock ya se descontó al despachar;
 *     no se descuenta de nuevo.
 *   - Si el pedido no fue despachado, se descuenta Inventario.cantidad y se libera
 *     la reserva de stock_reservado (una sola vez).
 */
async function facturarPedidoService(idPedido, idVendedor) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Obtener el pedido con sus detalles (dependencia con módulo 009/pedidos)
    const pedido = await obtenerPedidoParaFacturacion(idPedido, connection, true);
    if (!pedido) {
      const error = new Error('Pedido no encontrado');
      error.statusCode = 404;
      error.errorCode = 'PEDIDO_NO_ENCONTRADO';
      throw error;
    }

    if (pedido.estado === 'anulado') {
      const error = new Error('No se puede facturar un pedido anulado');
      error.statusCode = 409;
      error.errorCode = 'PEDIDO_ANULADO';
      throw error;
    }

    if (await obtenerVentaPorPedido(idPedido, connection, true)) {
      const error = new Error('El pedido ya tiene una venta asociada');
      error.statusCode = 409;
      error.errorCode = 'PEDIDO_YA_FACTURADO';
      throw error;
    }

    // RF-VEN-13: impedir facturar pedidos con saldo pendiente que no sean a crédito
    const esCredito = pedido.metodo_pago === 'credito';
    const estaPagado = parseFloat(pedido.saldo || 0) === 0;
    if (!esCredito && !estaPagado) {
      const error = new Error('No se puede facturar: el pedido tiene saldo pendiente y no es a crédito');
      error.statusCode = 409;
      error.errorCode = 'SALDO_PENDIENTE';
      throw error;
    }

    // Crear la venta confirmada a partir del pedido
    const idVenta = await crearVenta({
      Clientes_id: pedido.Clientes_id,
      id_vendedor: idVendedor,
      metodo_pago: pedido.metodo_pago,
      subtotal: pedido.subtotal,
      iva: pedido.iva,
      total: pedido.total,
      id_pedido: pedido.id,
      tipo_transaccion: pedido.metodo_pago,
      estado: 'confirmada'
    }, connection);

    // Crear los detalles de venta a partir de los detalles del pedido
    for (const detalle of pedido.detalles) {
      await connection.query(
        `INSERT INTO Detalle_Venta (cantidad, precio_unitario, precio_total, Ventas_id, Producto_id)
         VALUES (?, ?, ?, ?, ?)`,
        [detalle.cantidad, detalle.precio_unitario, detalle.precio_total, idVenta, detalle.Producto_id]
      );
    }

    // Descontar stock solo si el pedido aún no fue despachado (evitar doble descuento)
    const yaDespachado = ['entregado', 'enviado'].includes(pedido.estado);
    if (!yaDespachado) {
      for (const detalle of pedido.detalles) {
        const invId = await obtenerInventarioIdPorProducto(detalle.Producto_id, connection);
        if (!invId) {
          const error = new Error(`Producto ${detalle.Producto_id} no tiene inventario`);
          error.statusCode = 400;
          error.errorCode = 'PRODUCTO_SIN_INVENTARIO';
          throw error;
        }
        const descontado = await descontarStockVenta(
          invId, detalle.cantidad,
          `Despacho por facturación de pedido ${pedido.codigo || idPedido}`,
          idVendedor,
          connection,
          true
        );
        if (!descontado) {
          const error = new Error(
            `Existencia insuficiente para producto ${detalle.Producto_id}`
          );
          error.statusCode = 409;
          error.errorCode = 'STOCK_INSUFICIENTE';
          throw error;
        }
        if (!await liberarReservaPedido(detalle.Producto_id, detalle.cantidad, connection)) {
          const error = new Error(`La reserva del producto ${detalle.Producto_id} es inconsistente`);
          error.statusCode = 409;
          error.errorCode = 'RESERVA_INCONSISTENTE';
          throw error;
        }
      }
    }

    await connection.commit();
    return await obtenerVentaPorId(idVenta);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Obtener ventas para indicadores de desempeño (HU-104, HU-106).
 */
async function obtenerVentasIndicadoresService(desde, hasta) {
  return obtenerVentasParaIndicadores(desde, hasta);
}

/**
 * Obtener ventas por categoría para indicadores (HU-106).
 */
async function obtenerVentasPorCategoriaService(desde, hasta) {
  return obtenerVentasPorCategoria(desde, hasta);
}

module.exports = {
  crearVentaService,
  agregarProductosVentaService,
  quitarProductosVentaService,
  confirmarVentaService,
  anularVentaService,
  listarVentasService,
  obtenerVentaPorIdService,
  facturarPedidoService,
  obtenerVentasIndicadoresService,
  obtenerVentasPorCategoriaService
};
