/**
 * Servicio de Compras — Spec 007
 * Reglas de negocio RN-11, RN-12.
 * Transacción: compra + detalles + existencias + costo promedio (RN-11).
 */

const {
  crearCompraConDetalles,
  listarCompras,
  obtenerCompraPorId,
  proveedorExiste,
} = require('./compras.repository');
const { pool } = require('../../config/db');

const MENSAJES = {
  CREADO: 'Se ha registrado correctamente la compra',
  NO_ENCONTRADA: 'Compra no encontrada',
  PROVEEDOR_INEXISTENTE: 'El proveedor indicado no existe',
  PROVEEDOR_INACTIVO: 'El proveedor está inactivo',
  SIN_PRODUCTOS: 'La compra debe tener al menos un producto',
  TOTAL_INVALIDO: 'El total debe ser mayor a 0',
  FECHA_FUTURA: 'La fecha de compra no puede ser futura',
};

async function validarDetalles(detalles) {
  if (!Array.isArray(detalles) || detalles.length === 0) {
    const err = new Error(MENSAJES.SIN_PRODUCTOS);
    err.statusCode = 422;
    err.errorCode = 'SIN_PRODUCTOS';
    throw err;
  }
  let total = 0;
  for (const detalle of detalles) {
    if (!detalle.Producto_id || parseInt(detalle.cantidad, 10) <= 0) {
      const err = new Error('Producto y cantidad válidos son requeridos en cada línea');
      err.statusCode = 422;
      err.errorCode = 'DETALLE_INVALIDO';
      throw err;
    }
    if (parseFloat(detalle.costo_unitario) <= 0) {
      const err = new Error('El costo unitario debe ser mayor a 0');
      err.statusCode = 422;
      err.errorCode = 'COSTO_INVALIDO';
      throw err;
    }
    total += parseFloat(detalle.costo_unitario) * parseInt(detalle.cantidad, 10);
    detalle.subtotal = parseFloat((parseFloat(detalle.costo_unitario) * parseInt(detalle.cantidad, 10)).toFixed(2));
  }
  return parseFloat(total.toFixed(2));
}

/**
 * Crear una compra (HU-52).
 * RF-COM-01, RF-COM-02: proveedor activo, productos con cantidad y costo, total calculado;
 * transacción que suma existencias y recalcula costo promedio.
 */
async function crearCompraService(datos, id_usuario) {
  const {
    id_proveedor, metodo_pago, fecha_compra, observaciones,
    detalles, total: totalRecibido,
  } = datos;

  if (!id_proveedor) {
    const err = new Error('El proveedor es obligatorio');
    err.statusCode = 422;
    err.errorCode = 'PROVEEDOR_REQUERIDO';
    throw err;
  }
  if (!(await proveedorExiste(id_proveedor))) {
    const err = new Error(MENSAJES.PROVEEDOR_INEXISTENTE);
    err.statusCode = 400;
    err.errorCode = 'PROVEEDOR_INEXISTENTE';
    throw err;
  }

  const totalCalculado = await validarDetalles(detalles);
  if (totalCalculado <= 0) {
    const err = new Error(MENSAJES.TOTAL_INVALIDO);
    err.statusCode = 422;
    err.errorCode = 'TOTAL_INVALIDO';
    throw err;
  }

  if (fecha_compra) {
    const fechaCompra = new Date(fecha_compra);
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    if (fechaCompra > hoy) {
      const err = new Error(MENSAJES.FECHA_FUTURA);
      err.statusCode = 422;
      err.errorCode = 'FECHA_FUTURA';
      throw err;
    }
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const idCompra = await crearCompraConDetalles(
      {
        id_proveedor,
        metodo_pago,
        fecha_compra,
        observaciones,
        total: totalCalculado,
        id_usuario,
        detalles,
      },
      connection
    );

    await connection.commit();

    const compra = await obtenerCompraPorId(idCompra);
    return { ...compra, mensaje: MENSAJES.CREADO };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Listar compras (HU-54, HU-55).
 */
async function listarComprasService({ page, limit, estado, q, proveedor, desde, hasta }) {
  if (estado) {
    const err = new Error('No se puede filtrar el estado hasta que Compras.estado se persista en el esquema');
    err.statusCode = 501;
    err.errorCode = 'ESTADO_COMPRA_PENDIENTE_MIGRACION';
    throw err;
  }
  return listarCompras({ page, limit, estado, q, proveedor, desde, hasta });
}

/**
 * Detalle de una compra (HU-56).
 */
async function obtenerCompraService(idCompra) {
  const compra = await obtenerCompraPorId(idCompra);
  if (!compra) {
    const err = new Error(MENSAJES.NO_ENCONTRADA);
    err.statusCode = 404;
    err.errorCode = 'COMPRA_NO_ENCONTRADA';
    throw err;
  }
  return compra;
}

/**
 * La anulación permanece bloqueada hasta poder persistir su estado y motivo.
 */
async function anularCompraService(idCompra, motivo_anulacion, id_usuario) {
  if (!motivo_anulacion || String(motivo_anulacion).trim().length < 3) {
    const err = new Error('El motivo de anulación es obligatorio');
    err.statusCode = 422;
    err.errorCode = 'MOTIVO_REQUERIDO';
    throw err;
  }

  const err = new Error('No se puede anular una compra hasta que su estado y motivo se puedan persistir');
  err.statusCode = 501;
  err.errorCode = 'ANULACION_COMPRA_PENDIENTE_MIGRACION';
  throw err;
}

module.exports = {
  crearCompraService,
  listarComprasService,
  obtenerCompraService,
  anularCompraService,
  MENSAJES,
};
