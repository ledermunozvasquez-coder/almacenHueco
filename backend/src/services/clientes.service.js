const ErrorAplicacion = require('../utils/error-aplicacion');
const { crearCliente } = require('../models/cliente.model');

function errorNoEncontrado() {
  return new ErrorAplicacion('Cliente no encontrado', {
    statusCode: 404,
    code: 'CLIENTE_NO_ENCONTRADO',
  });
}

function errorDocumentoDuplicado() {
  return new ErrorAplicacion('Ya existe un cliente con ese documento', {
    statusCode: 409,
    code: 'DOCUMENTO_CLIENTE_DUPLICADO',
  });
}

function normalizarTipo(tipo) {
  if (tipo === undefined) return undefined;
  if (tipo === 'mayorista') return 'mayorista';
  if (tipo === 'detal') return 'detal';
  throw new ErrorAplicacion('El tipo de cliente no es válido', {
    statusCode: 422,
    code: 'TIPO_CLIENTE_INVALIDO',
  });
}

function crearServicioClientes(repository) {
  function adjuntarMeta(data, meta = {}) {
    return { data, meta };
  }

  async function resolverTipo(tipo) {
    const registroTipo = await repository.obtenerTipoCliente(normalizarTipo(tipo));
    if (!registroTipo) {
      throw new ErrorAplicacion('El tipo de cliente no existe en Tipo_Cliente', {
        statusCode: 422,
        code: 'TIPO_CLIENTE_NO_CONFIGURADO',
      });
    }
    return registroTipo;
  }

  async function validarVendedor(idVendedor) {
    if (idVendedor === undefined || idVendedor === null) return;
    if (!await repository.existeVendedor(Number(idVendedor))) {
      throw new ErrorAplicacion('El vendedor asignado no existe o está inactivo', {
        statusCode: 422,
        code: 'VENDEDOR_NO_VALIDO',
      });
    }
  }

  return {
    async listar(filtros = {}) {
      const resultado = await repository.listar({
        page: Number(filtros.page || 1),
        limit: Number(filtros.limit || 10),
        q: (filtros.q || '').trim(),
        tipo: normalizarTipo(filtros.tipo),
        estado: filtros.estado,
      });
      return adjuntarMeta(resultado.data.map(crearCliente), resultado.meta);
    },

    async obtener(id) {
      const fila = await repository.obtenerPorId(Number(id));
      if (!fila) throw errorNoEncontrado();
      const cliente = crearCliente(fila);
      return adjuntarMeta({
        ...cliente,
        creditos: fila.creditos.map((credito) => ({
          id_credito: Number(credito.id_credito),
          cupo_maximo: Number(credito.cupo_maximo),
          cuotas: Number(credito.cuotas),
          saldo_pendiente: Number(credito.saldo_pendiente),
          estado: credito.estado_credito,
          fecha_creacion: credito.fecha_creacion,
        })),
        ultimos_pedidos: fila.ultimos_pedidos.map((pedido) => ({
          id_pedido: Number(pedido.id_pedido),
          codigo: pedido.codigo,
          fecha_pedido: pedido.fecha_pedido,
          estado: pedido.estado,
          fecha_vencimiento: pedido.fecha_vencimiento,
          cantidad_detalles: Number(pedido.cantidad_detalles),
        })),
      });
    },

    async crear(datos) {
      const documento = datos.numero_documento.trim();
      if (await repository.existeDocumento(documento)) {
        throw errorDocumentoDuplicado();
      }
      const tipo = await resolverTipo(datos.tipo_cliente);
      if (datos.tipo_cliente === 'mayorista' && !datos.nit && !datos.razon_social) {
        throw new ErrorAplicacion('Un cliente mayorista requiere NIT o razón social', {
          statusCode: 422,
          code: 'MAYORISTA_SIN_RAZON_SOCIAL',
        });
      }
      await validarVendedor(datos.id_vendedor_asignado);
      try {
        const id = await repository.crear({
          tipo_documento: datos.nit ? 'NIT' : datos.tipo_documento.trim(),
          documento: datos.nit ? datos.nit.trim() : documento,
          primer_nombre: datos.nombre_contacto.trim(),
          primer_apellido: datos.apellido.trim(),
          telefono: datos.telefono.trim(),
          correo: datos.correo,
          razon_social: datos.razon_social,
          direccion: datos.direccion.trim(),
          ciudad: datos.ciudad.trim(),
          id_vendedor_asignado: datos.id_vendedor_asignado,
          id_tipo_cliente: tipo.id,
        });
        return crearCliente(await repository.obtenerPorId(id));
      } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
          throw new ErrorAplicacion('Ya existe un cliente con ese documento', {
            statusCode: 409,
            code: 'DOCUMENTO_CLIENTE_DUPLICADO',
            cause: error,
          });
        }
        throw error;
      }
    },

    async actualizar(id, datos) {
      const cliente = await repository.obtenerPorId(Number(id));
      if (!cliente) throw errorNoEncontrado();

      const cambios = { ...datos };
      if (cambios.nombre_contacto !== undefined) {
        cambios.primer_nombre = cambios.nombre_contacto;
        delete cambios.nombre_contacto;
      }
      if (cambios.apellido !== undefined) {
        cambios.primer_apellido = cambios.apellido;
        delete cambios.apellido;
      }
      if (cambios.nit !== undefined && cambios.nit !== null) {
        cambios.documento = cambios.nit;
        cambios.tipo_documento = 'NIT';
        delete cambios.nit;
      }
      if (cambios.acepta_tratamiento_datos !== undefined) {
        if (cambios.acepta_tratamiento_datos !== true) {
          throw new ErrorAplicacion('No se puede retirar la autorización desde la edición; use la eliminación del cliente', {
            statusCode: 422,
            code: 'AUTORIZACION_OBLIGATORIA',
          });
        }
        cambios.acepta_tratamiento_datos = 1;
      }
      await validarVendedor(cambios.id_vendedor_asignado);
      if (cambios.nombre_registrado !== undefined) {
        cambios.primer_nombre = cambios.nombre_registrado;
        delete cambios.nombre_registrado;
      }
      if (cambios.tipo_cliente !== undefined) {
        const registroTipo = await resolverTipo(cambios.tipo_cliente);
        cambios.Tipo_Cliente_id = registroTipo.id;
        delete cambios.tipo_cliente;
      }
      if (cambios.documento !== undefined
        && cambios.documento !== cliente.documento
        && await repository.existeDocumento(cambios.documento, Number(id))) {
        throw errorDocumentoDuplicado();
      }

      if (!await repository.actualizar(Number(id), cambios)) {
        throw errorNoEncontrado();
      }
      return { id_cliente: Number(id), actualizado: true };
    },

    async eliminar(id) {
      const cliente = await repository.obtenerPorId(Number(id));
      if (!cliente) throw errorNoEncontrado();
      const pedidos = await repository.contarPedidos(Number(id));
      if (pedidos > 0) {
        throw new ErrorAplicacion('No se puede eliminar un cliente con pedidos registrados', {
          statusCode: 409,
          code: 'CLIENTE_CON_PEDIDOS',
          details: { cantidad_pedidos: pedidos },
        });
      }
      if (!await repository.actualizar(Number(id), { estado_cliente: 0 })) {
        throw errorNoEncontrado();
      }
      return { id_cliente: Number(id), eliminado_logicamente: true };
    },

    async cambiarEstado(id, estado, confirmarPedidosPendientes = false) {
      if (estado !== 'activo' && estado !== 'inactivo') {
        throw new ErrorAplicacion('El estado debe ser activo o inactivo', {
          statusCode: 422,
          code: 'ESTADO_CLIENTE_INVALIDO',
        });
      }
      const cliente = await repository.obtenerPorId(Number(id));
      if (!cliente) throw errorNoEncontrado();

      const pedidosPendientes = estado === 'inactivo'
        ? await repository.contarPedidosPendientes(Number(id))
        : 0;
      if (pedidosPendientes > 0 && !confirmarPedidosPendientes) {
        throw new ErrorAplicacion(
          'El cliente tiene pedidos pendientes; confirme el cambio de estado',
          {
            statusCode: 409,
            code: 'CLIENTE_CON_PEDIDOS_PENDIENTES',
            details: {
              cantidad_pedidos: pedidosPendientes,
              requiere_confirmacion: true,
            },
          }
        );
      }

      if (!await repository.actualizar(Number(id), {
        estado_cliente: estado === 'activo' ? 1 : 0,
      })) {
        throw errorNoEncontrado();
      }
      return {
        id_cliente: Number(id),
        estado,
        pedidos_pendientes_confirmados: pedidosPendientes,
      };
    },
  };
}

module.exports = {
  crearServicioClientes,
};
