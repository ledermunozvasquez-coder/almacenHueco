const ErrorAplicacion = require('../utils/error-aplicacion');
const { crearProveedor } = require('../models/proveedor.model');

function errorNoEncontrado() {
  return new ErrorAplicacion('Proveedor no encontrado', {
    statusCode: 404,
    code: 'PROVEEDOR_NO_ENCONTRADO',
  });
}

function errorConCompras(cantidad) {
  return new ErrorAplicacion(
    'No se puede eliminar un proveedor que tiene compras asociadas',
    {
      statusCode: 409,
      code: 'PROVEEDOR_CON_COMPRAS',
      details: { cantidad_compras: cantidad },
    }
  );
}

function errorNitDuplicado(causa) {
  return new ErrorAplicacion('Ya existe un proveedor con ese NIT', {
    statusCode: 409,
    code: 'NIT_DUPLICADO',
    cause: causa,
  });
}

function convertirEstado(estado) {
  if (estado === undefined || estado === '') return undefined;
  return estado === 'activo' || estado === '1' ? 1 : 0;
}

function crearServicioProveedores(repository) {
  function adjuntarMeta(data, meta = {}) {
    return { data, meta };
  }

  return {
    async listar(filtros = {}) {
      const resultado = await repository.listar({
        estado: convertirEstado(filtros.estado),
        page: Number(filtros.page || 1),
        limit: Number(filtros.limit || 10),
        q: (filtros.q || '').trim(),
      });
      return adjuntarMeta(
        resultado.data.map(crearProveedor),
        resultado.meta
      );
    },

    async obtener(id) {
      const fila = await repository.obtenerPorId(Number(id));
      if (!fila) {
        throw errorNoEncontrado();
      }
      return adjuntarMeta(crearProveedor(fila));
    },

    async crear(datos) {
      const nit = datos.nit.trim();
      if (await repository.existeNit(nit) || await repository.existeDocumento(nit)) {
        throw errorNitDuplicado();
      }
      try {
        const id = await repository.crear({ ...datos, nit });
        return crearProveedor(await repository.obtenerPorId(id));
      } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') throw errorNitDuplicado(error);
        throw error;
      }
    },

    async actualizar(id, datos) {
      const proveedor = await repository.obtenerPorId(Number(id));
      if (!proveedor) {
        throw errorNoEncontrado();
      }

      if (datos.nit && datos.nit !== proveedor.nit) {
        const cantidadCompras = await repository.contarCompras(Number(id));
        if (cantidadCompras > 0) {
          throw new ErrorAplicacion(
            'No se puede modificar el NIT de un proveedor con compras registradas',
            {
              statusCode: 409,
              code: 'NIT_PROVEEDOR_CON_COMPRAS',
              details: { cantidad_compras: cantidadCompras },
            }
          );
        }
      }
      if (Number(proveedor.estado) === 0) {
        throw new ErrorAplicacion('No se puede editar un proveedor inactivo; actívelo primero', {
          statusCode: 409,
          code: 'PROVEEDOR_INACTIVO',
        });
      }
      if (datos.nit && datos.nit !== proveedor.nit
        && (await repository.existeNit(datos.nit, Number(id))
          || await repository.existeDocumento(datos.nit, Number(id)))) {
        throw errorNitDuplicado();
      }
      try {
        await repository.actualizar(Number(id), datos);
      } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') throw errorNitDuplicado(error);
        throw error;
      }
      return crearProveedor(await repository.obtenerPorId(Number(id)));
    },

    async cambiarEstado(id, estado) {
      if (!await repository.obtenerPorId(Number(id))) {
        throw errorNoEncontrado();
      }
      await repository.actualizar(Number(id), { estado: estado === 'activo' ? 1 : 0 });
      return { id_proveedor: Number(id), estado };
    },

    async eliminar(id) {
      const proveedor = await repository.obtenerPorId(Number(id));
      if (!proveedor) {
        throw errorNoEncontrado();
      }
      const cantidadCompras = await repository.contarCompras(Number(id));
      if (cantidadCompras > 0) {
        throw errorConCompras(cantidadCompras);
      }

      try {
        if (!await repository.eliminar(Number(id))) {
          throw errorNoEncontrado();
        }
      } catch (error) {
        if (
          error.code === 'ER_ROW_IS_REFERENCED_2'
          || error.code === 'ER_ROW_IS_REFERENCED'
        ) {
          throw new ErrorAplicacion(
            'No se puede eliminar el proveedor porque existen compras asociadas',
            { statusCode: 409, code: 'PROVEEDOR_CON_COMPRAS', cause: error }
          );
        }
        throw error;
      }
      return { id_proveedor: Number(id), eliminado: true };
    },
  };
}

module.exports = {
  crearServicioProveedores,
};
