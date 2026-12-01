/**
 * Servicio de Productos e Inventario — Spec 005
 * Reglas de negocio RN-06, RN-07, RN-08.
 * Márgenes por defecto RN-06: mayorista 20 %, detal 25 % (pendiente tabla Parametro).
 */

const {
  listarProductos,
  buscarProductos,
  obtenerProductoPorId,
  categoriaActiva,
  calcularPrecioDetal,
  calcularPrecioMayorista,
  obtenerInventarioPorProducto,
  editarProducto,
  contarTransaccionesProducto,
  contarMovimientosDeInventario,
  eliminarProducto,
  productosSinVentas,
  existenciasBajas,
  ajustarExistencia,
  listarMovimientos,
  comportamientoProducto,
  catalogo,
} = require('./productos.repository');
const { pool } = require('../../config/db');
const { registrarHistorial } = require('../../utils/historial');

const MARGEN_MAYORISTA_DEFAULT = 0.20;
const MARGEN_DETAL_DEFAULT = 0.25;

const MENSAJES = {
  CREADO: 'Producto creado exitosamente',
  EDITADO: 'Producto modificado correctamente',
  ELIMINADO: 'Producto eliminado correctamente',
  AJUSTE: 'Existencia ajustada correctamente',
  DUPLICADO: 'Ya existe un producto con ese código',
  NO_ENCONTRADO: 'Producto no encontrado',
  CATEGORIA_INACTIVA: 'La categoría indicada no existe o está inactiva',
  CODIGO_INVALIDO: 'El código del producto es obligatorio',
  STOCK_INSUFICIENTE: 'No hay existencia disponible suficiente',
  AJUSTE_DEBAJO_RESERVAS: 'El ajuste dejaría la existencia por debajo de las unidades separadas',
  TIENE_TRANSACCIONES: 'El producto tiene transacciones asociadas; inactívelo en lugar de eliminarlo',
  STOCK_NEGATIVO: 'La existencia no puede quedar negativa',
};

function precioMayorista(costo) {
  return calcularPrecioMayorista(costo);
}

function precioDetal(costo) {
  return calcularPrecioDetal(costo);
}

/**
 * Crear producto (HU-34).
 * Transacción: Producto + Inventario + Movimiento_Inventario (entrada inicial).
 * RF-PRD-01, RF-PRD-02, RF-PRD-03.
 */
async function crearProductoService(datos) {
  const { codigo, nombre, id_categoria, costo, existencia_inicial } = datos;

  if (!codigo) {
    const err = new Error(MENSAJES.CODIGO_INVALIDO);
    err.statusCode = 422;
    err.errorCode = 'CODIGO_REQUERIDO';
    throw err;
  }
  if (!nombre || String(nombre).trim().length < 3) {
    const err = new Error('El nombre es obligatorio (mínimo 3 caracteres)');
    err.statusCode = 422;
    err.errorCode = 'NOMBRE_INVALIDO';
    throw err;
  }
  if (!id_categoria) {
    const err = new Error('La categoría es obligatoria');
    err.statusCode = 422;
    err.errorCode = 'CATEGORIA_REQUERIDA';
    throw err;
  }
  if (!(await categoriaActiva(id_categoria))) {
    const err = new Error(MENSAJES.CATEGORIA_INACTIVA);
    err.statusCode = 409;
    err.errorCode = 'CATEGORIA_INACTIVA';
    throw err;
  }
  const costoNumerico = parseFloat(costo);
  if (isNaN(costoNumerico) || costoNumerico < 0) {
    const err = new Error('El costo debe ser un número mayor o igual a 0');
    err.statusCode = 422;
    err.errorCode = 'COSTO_INVALIDO';
    throw err;
  }
  const existenciaNumerica = parseInt(existencia_inicial, 10);
  if (isNaN(existenciaNumerica) || existenciaNumerica < 0) {
    const err = new Error('La existencia inicial debe ser un entero mayor o igual a 0');
    err.statusCode = 422;
    err.errorCode = 'EXISTENCIA_INVALIDA';
    throw err;
  }
  const errEsquema = new Error(
    'No se puede crear el producto completo: el esquema instalado no persiste código, referencia, descripción, talla, color ni precios por tipo de cliente'
  );
  errEsquema.statusCode = 501;
  errEsquema.errorCode = 'PRODUCTO_PENDIENTE_MIGRACION';
  throw errEsquema;
}

/**
 * Listar productos (HU-37). Oculta costo si no hay permiso (RNF-PRD-12).
 */
async function listarProductosService(filtros, incluirCosto) {
  return listarProductos(filtros, incluirCosto);
}

/**
 * Buscar productos (HU-38).
 */
async function buscarProductosService(filtros, incluirCosto) {
  return buscarProductos(filtros, incluirCosto);
}

/**
 * Detalle de producto (HU-39).
 */
async function obtenerProductoService(idProducto, incluirCosto) {
  const producto = await obtenerProductoPorId(idProducto, { incluirCosto });
  if (!producto) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'PRODUCTO_NO_ENCONTRADO';
    throw err;
  }
  return producto;
}

/**
 * Editar producto (HU-35).
 * RF-PRD-07: la existencia no se modifica por edición.
 */
async function editarProductoService(idProducto, datos, id_usuario) {
  const producto = await obtenerProductoPorId(idProducto);
  if (!producto) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'PRODUCTO_NO_ENCONTRADO';
    throw err;
  }

  const datosParaGuardar = { ...datos };
  delete datosParaGuardar.existencia;
  delete datosParaGuardar.stock;

  const exito = await editarProducto(idProducto, datosParaGuardar);
  if (!exito) {
    const err = new Error('No se pudo actualizar el producto');
    err.statusCode = 500;
    err.errorCode = 'UPDATE_FAILED';
    throw err;
  }

  if (id_usuario && (datos.costo !== undefined || datos.precio_venta !== undefined)) {
    await registrarHistorial(
      pool,
      {
        tabla: 'Producto',
        id_registro: idProducto,
        accion: 'CAMBIO_PRECIO_COSTO',
        valores_nuevo: JSON.stringify({ costo: datos.costo, precio_venta: datos.precio_venta }),
        id_usuario,
      }
    );
  }

  return { id: idProducto, mensaje: MENSAJES.EDITADO };
}

/**
 * Cambiar estado de producto con motivo (HU-36).
 */
async function cambiarEstadoProductoService(idProducto, estado, motivo, id_usuario) {
  if (!['activo', 'inactivo', 1, 0, '1', '0'].includes(estado)) {
    const err = new Error('Estado inválido: activo o inactivo');
    err.statusCode = 422;
    err.errorCode = 'ESTADO_INVALIDO';
    throw err;
  }
  if (!motivo || String(motivo).trim().length === 0 || String(motivo).trim().length > 150) {
    const err = new Error('El motivo es obligatorio (máximo 150 caracteres)');
    err.statusCode = 422;
    err.errorCode = 'MOTIVO_REQUERIDO';
    throw err;
  }

  const producto = await obtenerProductoPorId(idProducto);
  if (!producto) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'PRODUCTO_NO_ENCONTRADO';
    throw err;
  }

  const err = new Error('No se puede cambiar el estado del producto: el motivo no se persiste en el esquema actual');
  err.statusCode = 501;
  err.errorCode = 'CAMBIO_ESTADO_PRODUCTO_PENDIENTE_MIGRACION';
  throw err;
}

/**
 * Productos sin ventas en los últimos N meses (HU-36, RF-PRD-10).
 */
async function productosSinVentasService(meses = 6) {
  return productosSinVentas(meses);
}

/**
 * Alertas de existencias bajas (HU-42, RF-PRD-18).
 */
async function existenciasBajasService() {
  return existenciasBajas();
}

/**
 * Eliminar producto (HU-41).
 * RF-PRD-17: impedir si tiene transacciones.
 */
async function eliminarProductoService(idProducto, id_usuario) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const producto = await obtenerProductoPorId(idProducto, {}, connection);
    if (!producto) {
      const err = new Error(MENSAJES.NO_ENCONTRADO);
      err.statusCode = 404;
      err.errorCode = 'PRODUCTO_NO_ENCONTRADO';
      throw err;
    }

    const transacciones = await contarTransaccionesProducto(idProducto, connection);
    if (transacciones > 0) {
      const err = new Error(MENSAJES.TIENE_TRANSACCIONES);
      err.statusCode = 409;
      err.errorCode = 'PRODUCTO_CON_TRANSACCIONES';
      throw err;
    }

    const inventario = await obtenerInventarioPorProducto(idProducto, connection);
    const movimientos = inventario
      ? await contarMovimientosDeInventario(inventario.id, connection)
      : 0;
    if (movimientos > 0) {
      const err = new Error(MENSAJES.TIENE_TRANSACCIONES);
      err.statusCode = 409;
      err.errorCode = 'PRODUCTO_CON_TRANSACCIONES';
      throw err;
    }

    const exito = await eliminarProducto(idProducto, connection);
    if (!exito) {
      const err = new Error('No se pudo eliminar el producto');
      err.statusCode = 500;
      err.errorCode = 'DELETE_FAILED';
      throw err;
    }

    if (id_usuario) {
      await registrarHistorial(connection, {
        tabla: 'Producto',
        id_registro: idProducto,
        accion: 'ELIMINAR',
        valores_anterior: JSON.stringify({ nombre: producto.nombre }),
        id_usuario,
      });
    }

    await connection.commit();
    return { id: idProducto, mensaje: MENSAJES.ELIMINADO };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Ajuste de existencia por inventario físico (HU-43).
 * RF-PRD-20, RF-PRD-21.
 */
async function ajustarExistenciaService(idProducto, cantidad, motivo, id_usuario) {
  if (!motivo || String(motivo).trim().length < 3) {
    const err = new Error('El motivo es obligatorio');
    err.statusCode = 422;
    err.errorCode = 'MOTIVO_REQUERIDO';
    throw err;
  }
  const cantidadNumerica = parseInt(cantidad, 10);
  if (isNaN(cantidadNumerica) || cantidadNumerica < 0) {
    const err = new Error('La cantidad debe ser un entero mayor o igual a 0');
    err.statusCode = 422;
    err.errorCode = 'CANTIDAD_INVALIDA';
    throw err;
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const resultado = await ajustarExistencia(
      idProducto, cantidadNumerica, String(motivo).trim(), id_usuario, connection
    );
    await connection.commit();
    return { ...resultado, mensaje: MENSAJES.AJUSTE };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Kardex de un producto (HU-43, RF-PRD-22).
 */
async function listarMovimientosService(idProducto, filtros) {
  const producto = await obtenerProductoPorId(idProducto);
  if (!producto) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'PRODUCTO_NO_ENCONTRADO';
    throw err;
  }
  return listarMovimientos(idProducto, filtros);
}

/**
 * Comportamiento de un producto (HU-40, RF-PRD-15).
 */
async function comportamientoProductoService(idProducto, filtros) {
  const producto = await obtenerProductoPorId(idProducto);
  if (!producto) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'PRODUCTO_NO_ENCONTRADO';
    throw err;
  }
  return comportamientoProducto(idProducto, filtros);
}

/**
 * Catálogo público (HU-44).
 * Precio según tipo de cliente: detal para visitantes; mayorista si el cliente autenticado lo es.
 */
async function catalogoService(filtros, tipoCliente) {
  const resultado = await catalogo(filtros);
  const usarMayorista = tipoCliente === 'mayorista';
  const data = resultado.data.map((p) => ({
    ...p,
    precio: usarMayorista ? precioMayorista(p.costo || 0) : p.precio_detal,
  }));
  return { data, meta: resultado.meta };
}

module.exports = {
  crearProductoService,
  listarProductosService,
  buscarProductosService,
  obtenerProductoService,
  editarProductoService,
  cambiarEstadoProductoService,
  productosSinVentasService,
  existenciasBajasService,
  eliminarProductoService,
  ajustarExistenciaService,
  listarMovimientosService,
  comportamientoProductoService,
  catalogoService,
  precioMayorista,
  precioDetal,
  MENSAJES,
};
