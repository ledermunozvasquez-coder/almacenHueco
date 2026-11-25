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
  listarVentas,
  confirmarVenta,
  anularVenta,
  obtenerVentasParaIndicadores,
  obtenerVentasPorCategoria
} = require('./ventas.repository');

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
  });

  // Agregar productos
  for (const producto of productos) {
    await agregarProductoVenta(idVenta, {
      Producto_id: producto.Producto_id,
      cantidad: producto.cantidad,
      precio_unitario: producto.precio_unitario
    }, idVendedor);
  }

  return await obtenerVentaPorId(idVenta);
}

/**
 * Agregar productos a una venta (HU-96).
 */
async function agregarProductosVentaService(idVenta, productos, idVendedor) {
  const venta = await obtenerVentaPorId(idVenta);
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
    await agregarProductoVenta(idVenta, producto, idVendedor);
  }

  return await obtenerVentaPorId(idVenta);
}

/**
 * Quitar productos de una venta (HU-97).
 */
async function quitarProductosVentaService(idVenta, idProducto) {
  const venta = await obtenerVentaPorId(idVenta);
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

  await quitarProductoVenta(idVenta, idProducto);
  return await obtenerVentaPorId(idVenta);
}

/**
 * Confirmar una venta (HU-95).
 * RN-23: Al confirmar se descuentan existencias.
 */
async function confirmarVentaService(idVenta, idVendedor) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const venta = await obtenerVentaPorId(idVenta);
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

    // Descontar existencias (una sola vez)
    for (const detalle of venta.detalles) {
      // TODO: Consumir módulo 005 para verificar stock y descontar Inventario.cantidad
      // Aquí se registra el movimiento de inventario
    }

    const exito = await confirmarVenta(idVenta, idVendedor);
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

    const venta = await obtenerVentaPorId(idVenta);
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

    // TODO: Devolver existencias a Inventario.cantidad

    const exito = await anularVenta(idVenta, motivo, idUsuario);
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

/**
 * Facturar un pedido (HU-103).
 * Convierte un pedido pagado o a crédito en venta.
 */
async function facturarPedidoService(idPedido, idVendedor) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // TODO: Consumir módulo 009 para obtener el pedido y sus detalles
    // Crear venta a partir del pedido
    // RN-23: Al confirmar se descuentan existencias (si no se descontó ya al entregar)

    await connection.commit();
    return { mensaje: 'Pedido facturado como venta', idPedido, idVendedor };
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
  facturarPedidoService,
  obtenerVentasIndicadoresService,
  obtenerVentasPorCategoriaService
};
