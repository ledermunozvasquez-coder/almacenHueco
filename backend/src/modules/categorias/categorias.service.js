/**
 * Servicio de Categorías — Spec 004
 * Reglas de negocio RN-05.
 */

const {
  listarCategorias,
  obtenerCategoriaPorId,
  existeCategoriaConNombre,
  contarProductosDeCategoria,
  crearCategoria,
  editarCategoria,
  cambiarEstadoCategoria,
  eliminarCategoria,
  registrarHistorialCategoria,
  listarHistorialCategoria,
  restaurarHistorialCategoria,
} = require('./categorias.repository');
const { pool } = require('../../config/db');
const { registrarHistorial } = require('../../utils/historial');

const MENSAJES = {
  CREADO: 'Categoría creada correctamente',
  EDITADO: 'Categoría actualizada correctamente',
  ELIMINADO: 'Categoría eliminada correctamente',
  ESTADO: 'El estado de la categoría se actualizó correctamente',
  DUPLICADO: 'Ya existe una categoría con ese nombre',
  NO_ENCONTRADO: 'Categoría no encontrada',
  TIENE_PRODUCTOS: 'No se puede eliminar: la categoría tiene productos asociados',
  NO_CICLO: 'No se puede asignar una categoría como padre de sí misma',
};

async function validarNombreCategoria(nombre, idCategoriaExcluir) {
  if (!nombre || String(nombre).trim().length < 2 || String(nombre).trim().length > 60) {
    const err = new Error('El nombre es obligatorio (2-60 caracteres)');
    err.statusCode = 422;
    err.errorCode = 'NOMBRE_CATEGORIA_INVALIDO';
    throw err;
  }
  const duplicado = await existeCategoriaConNombre(String(nombre).trim(), idCategoriaExcluir);
  if (duplicado) {
    const err = new Error(MENSAJES.DUPLICADO);
    err.statusCode = 409;
    err.errorCode = 'CATEGORIA_DUPLICADA';
    throw err;
  }
  return String(nombre).trim();
}

/**
 * Crear categoría (HU-27).
 * RF-CAT-01: nombre único obligatorio, descripción, categoría padre opcional.
 */
async function crearCategoriaService({ nombre, descripcion, id_categoria_padre }, id_usuario) {
  const nombreLimpio = await validarNombreCategoria(nombre);
  if (id_categoria_padre) {
    const err = new Error('La jerarquía requiere la columna id_categoria_padre, pendiente de migración');
    err.statusCode = 501;
    err.errorCode = 'JERARQUIA_CATEGORIA_PENDIENTE_MIGRACION';
    throw err;
  }
  if (descripcion && String(descripcion).length > 200) {
    const err = new Error('La descripción no puede exceder 200 caracteres');
    err.statusCode = 422;
    err.errorCode = 'DESCRIPCION_LARGA';
    throw err;
  }
  const idCategoria = await crearCategoria(
    { nombre: nombreLimpio, descripcion: descripcion || null }
  );

  if (id_usuario) {
    await registrarHistorial(
      pool,
      {
        tabla: 'Categoria',
        id_registro: idCategoria,
        accion: 'CREAR',
        valores_nuevo: JSON.stringify({ nombre: nombreLimpio, descripcion }),
        id_usuario,
      }
    );
  }

  return { id: idCategoria, nombre: nombreLimpio, mensaje: MENSAJES.CREADO };
}

/**
 * Listar categorías (HU-28, HU-29).
 */
async function listarCategoriasService({ page, limit, estado, q }) {
  return listarCategorias({ page, limit, estado, q });
}

/**
 * Detalle de categoría (HU-30).
 */
async function obtenerCategoriaService(idCategoria) {
  const categoria = await obtenerCategoriaPorId(idCategoria);
  if (!categoria) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'CATEGORIA_NO_ENCONTRADA';
    throw err;
  }
  return categoria;
}

/**
 * Editar categoría (HU-31). Registra versión anterior en historial.
 */
async function editarCategoriaService(idCategoria, { nombre, descripcion }, id_usuario) {
  const categoria = await obtenerCategoriaPorId(idCategoria);
  if (!categoria) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'CATEGORIA_NO_ENCONTRADA';
    throw err;
  }

  const cambios = {};
  let nombreLimpio = categoria.nombre;
  if (nombre !== undefined) {
    nombreLimpio = await validarNombreCategoria(nombre, idCategoria);
    cambios.nombre_anterior = categoria.nombre;
    cambios.nombre_nuevo = nombreLimpio;
  }
  if (descripcion !== undefined) {
    if (String(descripcion).length > 200) {
      const err = new Error('La descripción no puede exceder 200 caracteres');
      err.statusCode = 422;
      err.errorCode = 'DESCRIPCION_LARGA';
      throw err;
    }
    cambios.descripcion_anterior = categoria.descripcion;
    cambios.descripcion_nueva = descripcion;
  }

  if (Object.keys(cambios).length === 0) {
    return { id: idCategoria, mensaje: 'Sin cambios' };
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await registrarHistorialCategoria({
      id_categoria: idCategoria,
      nombre_anterior: categoria.nombre,
      descripcion_anterior: categoria.descripcion,
      id_usuario,
    }, connection);
    const exito = await editarCategoria(idCategoria, {
      nombre: nombreLimpio,
      descripcion: descripcion === undefined ? categoria.descripcion : descripcion,
    }, connection);
    if (!exito) {
      const err = new Error('No se pudo actualizar la categoría');
      err.statusCode = 500;
      err.errorCode = 'UPDATE_FAILED';
      throw err;
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      const err = new Error(MENSAJES.DUPLICADO);
      err.statusCode = 409;
      err.errorCode = 'CATEGORIA_DUPLICADA';
      throw err;
    }
    if (error.code === 'ER_NO_SUCH_TABLE') {
      const err = new Error('Historial de categorías pendiente de migración (tabla HistorialCategoria)');
      err.statusCode = 501;
      err.errorCode = 'HISTORIAL_PENDIENTE_MIGRACION';
      throw err;
    }
    throw error;
  } finally {
    connection.release();
  }

  return { id: idCategoria, nombre: nombreLimpio, mensaje: MENSAJES.EDITADO };
}

/**
 * Cambiar estado de categoría (HU-33).
 */
async function cambiarEstadoCategoriaService(idCategoria, estado, id_usuario) {
  if (!['activa', 'inactiva', 1, 0, '1', '0'].includes(estado)) {
    const err = new Error('Estado inválido: activa o inactiva');
    err.statusCode = 422;
    err.errorCode = 'ESTADO_INVALIDO';
    throw err;
  }
  const estadoNumerico = estado === 'activa' || estado === 1 || estado === '1' ? 1 : 0;

  const categoria = await obtenerCategoriaPorId(idCategoria);
  if (!categoria) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'CATEGORIA_NO_ENCONTRADA';
    throw err;
  }

  const exito = await cambiarEstadoCategoria(idCategoria, estadoNumerico);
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
        tabla: 'Categoria',
        id_registro: idCategoria,
        accion: `CAMBIO_ESTADO_${estadoNumerico}`,
        valores_nuevo: JSON.stringify({ estado: estadoNumerico }),
        id_usuario,
      }
    );
  }

  return {
    id: idCategoria,
    estado: estadoNumerico === 1 ? 'activa' : 'inactiva',
    mensaje: MENSAJES.ESTADO,
  };
}

/**
 * Eliminar categoría (HU-32).
 * RF-CAT-08: solo sin productos ni subcategorías.
 */
async function eliminarCategoriaService(idCategoria, id_usuario) {
  const categoria = await obtenerCategoriaPorId(idCategoria);
  if (!categoria) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'CATEGORIA_NO_ENCONTRADA';
    throw err;
  }

  const productos = await contarProductosDeCategoria(idCategoria);
  if (productos > 0) {
    const err = new Error(MENSAJES.TIENE_PRODUCTOS);
    err.statusCode = 409;
    err.errorCode = 'CATEGORIA_CON_PRODUCTOS';
    throw err;
  }

  const exito = await eliminarCategoria(idCategoria);
  if (!exito) {
    const err = new Error('No se pudo eliminar la categoría');
    err.statusCode = 500;
    err.errorCode = 'DELETE_FAILED';
    throw err;
  }

  if (id_usuario) {
    await registrarHistorial(
      pool,
      {
        tabla: 'Categoria',
        id_registro: idCategoria,
        accion: 'ELIMINAR',
        valores_anterior: JSON.stringify({ nombre: categoria.nombre }),
        id_usuario,
      }
    );
  }

  return { id: idCategoria, mensaje: MENSAJES.ELIMINADO };
}

/**
 * Historial de versiones de una categoría (HU-31).
 * Tabla HistorialCategoria pendiente de migración.
 */
async function listarHistorialService(idCategoria) {
  const categoria = await obtenerCategoriaPorId(idCategoria);
  if (!categoria) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'CATEGORIA_NO_ENCONTRADA';
    throw err;
  }
  try {
    return await listarHistorialCategoria(idCategoria);
  } catch (error) {
    if (error.code !== 'ER_NO_SUCH_TABLE') throw error;
    const err = new Error('Historial de categorías no disponible: tabla HistorialCategoria pendiente de migración');
    err.statusCode = 501;
    err.errorCode = 'HISTORIAL_PENDIENTE_MIGRACION';
    throw err;
  }
}

/**
 * Restaurar una versión anterior (HU-31).
 */
async function restaurarHistorialService(idCategoria, idHistorial, id_usuario) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const exito = await restaurarHistorialCategoria(idCategoria, idHistorial, id_usuario, connection);
    if (!exito) {
      const err = new Error('Versión de historial no encontrada');
      err.statusCode = 404;
      err.errorCode = 'HISTORIAL_NO_ENCONTRADO';
      throw err;
    }
    await connection.commit();
    return { id: idCategoria, mensaje: 'Versión restaurada correctamente' };
  } catch (error) {
    await connection.rollback();
    if (error.statusCode) throw error;
    if (error.code === 'ER_DUP_ENTRY') {
      const err = new Error(MENSAJES.DUPLICADO);
      err.statusCode = 409;
      err.errorCode = 'CATEGORIA_DUPLICADA';
      throw err;
    }
    if (error.code !== 'ER_NO_SUCH_TABLE') throw error;
    const err = new Error('Restauración no disponible: tabla HistorialCategoria pendiente de migración');
    err.statusCode = 501;
    err.errorCode = 'HISTORIAL_PENDIENTE_MIGRACION';
    throw err;
  } finally {
    connection.release();
  }
}

module.exports = {
  crearCategoriaService,
  listarCategoriasService,
  obtenerCategoriaService,
  editarCategoriaService,
  cambiarEstadoCategoriaService,
  eliminarCategoriaService,
  listarHistorialService,
  restaurarHistorialService,
  MENSAJES,
};
