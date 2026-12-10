const ErrorAplicacion = require('../utils/error-aplicacion');
const { crearCategoria } = require('../models/categoria.model');

function errorCategoriaNoEncontrada() {
  return new ErrorAplicacion('Categoría no encontrada', {
    statusCode: 404,
    code: 'CATEGORIA_NO_ENCONTRADA',
  });
}

function convertirEstado(estado) {
  return estado === 'activa' || estado === 'activo' || estado === '1' || estado === 1
    ? 1
    : 0;
}

function errorDuplicada(causa) {
  return new ErrorAplicacion('Ya existe una categoría con ese nombre', {
    statusCode: 409,
    code: 'CATEGORIA_DUPLICADA',
    cause: causa,
  });
}

function crearServicioCategorias(repository, historialRepository = null) {
  function adjuntarMeta(resultado) {
    return {
      ...resultado,
      data: resultado.data.map(crearCategoria),
    };
  }

  async function validarPadre(idPadre, idPropio) {
    if (idPadre === undefined || idPadre === null) return null;
    if (idPropio !== undefined && Number(idPadre) === Number(idPropio)) {
      throw new ErrorAplicacion('Una categoría no puede ser su propia categoría padre', {
        statusCode: 422,
        code: 'CATEGORIA_PADRE_INVALIDA',
      });
    }
    const padre = await repository.obtenerPorId(Number(idPadre));
    if (!padre) {
      throw new ErrorAplicacion('La categoría padre no existe', {
        statusCode: 422,
        code: 'CATEGORIA_PADRE_NO_EXISTE',
      });
    }
    if (padre.id_categoria_padre) {
      throw new ErrorAplicacion('Solo se admite un nivel de subcategorías', {
        statusCode: 422,
        code: 'JERARQUIA_MAXIMA',
      });
    }
    if (Number(padre.estado) !== 1) {
      throw new ErrorAplicacion('La categoría padre está inactiva', {
        statusCode: 409,
        code: 'CATEGORIA_PADRE_INACTIVA',
      });
    }
    return padre;
  }

  return {
    async listar(filtros = {}) {
      const resultado = await repository.listar({
        page: Number(filtros.page || 1),
        limit: Number(filtros.limit || 10),
        estado: filtros.estado === undefined
          ? undefined
          : convertirEstado(filtros.estado),
        q: (filtros.q || '').trim(),
      });
      return adjuntarMeta(resultado);
    },

    async obtener(id) {
      const fila = await repository.obtenerPorId(Number(id));
      if (!fila) {
        throw errorCategoriaNoEncontrada();
      }
      return {
        data: crearCategoria(fila),
        meta: null,
      };
    },

    async crear(datos) {
      await validarPadre(datos.id_categoria_padre);
      if (await repository.existeNombre(datos.nombre)) {
        throw new ErrorAplicacion('Ya existe una categoría con ese nombre', {
          statusCode: 409,
          code: 'CATEGORIA_DUPLICADA',
        });
      }
      try {
        return crearCategoria(await repository.crear(datos));
      } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
          throw new ErrorAplicacion('Ya existe una categoría con ese nombre', {
            statusCode: 409,
            code: 'CATEGORIA_DUPLICADA',
            cause: error,
          });
        }
        throw error;
      }
    },

    async cambiarEstado(id, estado) {
      const fila = await repository.actualizarEstado(
        Number(id),
        convertirEstado(estado)
      );
      if (!fila) {
        throw errorCategoriaNoEncontrada();
      }
      return crearCategoria(fila);
    },

    async eliminar(id) {
      const categoria = await repository.obtenerPorId(Number(id));
      if (!categoria) {
        throw errorCategoriaNoEncontrada();
      }
      const cantidadProductos = await repository.contarProductos(Number(id));
      if (cantidadProductos > 0) {
        throw new ErrorAplicacion('No se puede eliminar una categoría con productos asociados', {
          statusCode: 409,
          code: 'CATEGORIA_CON_PRODUCTOS',
          details: { cantidad_productos: cantidadProductos },
        });
      }
      try {
        if (!await repository.eliminar(Number(id))) {
          throw errorCategoriaNoEncontrada();
        }
      } catch (error) {
        if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED') {
          throw new ErrorAplicacion(
            'No se puede eliminar una categoría con registros asociados',
            { statusCode: 409, code: 'CATEGORIA_CON_DEPENDENCIAS', cause: error }
          );
        }
        throw error;
      }
    },

    async actualizar(id, datos, usuario) {
      const actual = await repository.obtenerPorId(Number(id));
      if (!actual) throw errorCategoriaNoEncontrada();
      if (datos.nombre !== undefined && await repository.existeNombre(datos.nombre, Number(id))) {
        throw errorDuplicada();
      }
      const cambios = {};
      if (datos.nombre !== undefined) cambios.nombre = datos.nombre.trim();
      if (datos.descripcion !== undefined) cambios.descripcion = datos.descripcion;
      try {
        const fila = await repository.ejecutarTransaccion(async (conexion) => {
          const actualizada = await repository.actualizar(Number(id), cambios, conexion);
          if (historialRepository) {
            await historialRepository.registrar({
              tabla: 'Categoria',
              idRegistro: Number(id),
              accion: 'ACTUALIZAR',
              valoresAnteriores: { nombre: actual.nombre, descripcion: actual.descripcion },
              valoresNuevos: cambios,
              idUsuario: usuario.id,
            }, conexion);
          }
          return actualizada;
        });
        return crearCategoria(fila);
      } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') throw errorDuplicada(error);
        throw error;
      }
    },

    async obtenerHistorial(id) {
      if (!await repository.obtenerPorId(Number(id))) throw errorCategoriaNoEncontrada();
      const filas = await historialRepository.listarPorRegistro({
        tabla: 'Categoria',
        idRegistro: Number(id),
      });
      return { data: filas, meta: { total: filas.length } };
    },

    async restaurarHistorial(id, idHistorial, usuario) {
      const actual = await repository.obtenerPorId(Number(id));
      if (!actual) throw errorCategoriaNoEncontrada();
      const version = await historialRepository.obtener({
        tabla: 'Categoria',
        idRegistro: Number(id),
        idHistorial: Number(idHistorial),
      });
      if (!version || !version.valores_anteriores) {
        throw new ErrorAplicacion('La versión del historial no existe', {
          statusCode: 404,
          code: 'HISTORIAL_NO_ENCONTRADO',
        });
      }
      const restaurar = {};
      if (version.valores_anteriores.nombre !== undefined) restaurar.nombre = version.valores_anteriores.nombre;
      if (version.valores_anteriores.descripcion !== undefined) restaurar.descripcion = version.valores_anteriores.descripcion;
      if (restaurar.nombre && await repository.existeNombre(restaurar.nombre, Number(id))) {
        throw errorDuplicada();
      }
      const fila = await repository.ejecutarTransaccion(async (conexion) => {
        const restaurada = await repository.actualizar(Number(id), restaurar, conexion);
        await historialRepository.registrar({
          tabla: 'Categoria',
          idRegistro: Number(id),
          accion: 'RESTAURAR',
          valoresAnteriores: { nombre: actual.nombre, descripcion: actual.descripcion },
          valoresNuevos: { ...restaurar, id_historial_origen: Number(idHistorial) },
          idUsuario: usuario.id,
        }, conexion);
        return restaurada;
      });
      return crearCategoria(fila);
    },
  };
}

module.exports = {
  crearServicioCategorias,
  convertirEstado,
};
