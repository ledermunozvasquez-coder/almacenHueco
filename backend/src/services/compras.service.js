const ErrorAplicacion = require('../utils/error-aplicacion');
const { crearCompra } = require('../models/compra.model');
const {
  generarPdfCompra,
  generarPdfPeriodo,
} = require('../utils/reporte-compras');

const TAMANO_MAXIMO_PDF = 10 * 1024 * 1024;

function validarTamanoPdf(contenido) {
  if (!Buffer.isBuffer(contenido)) {
    throw new ErrorAplicacion('El generador produjo un documento PDF inválido', {
      statusCode: 500,
      code: 'PDF_INVALIDO',
    });
  }
  if (contenido.length > TAMANO_MAXIMO_PDF) {
    throw new ErrorAplicacion('El documento PDF supera el tamaño máximo de 10 MB', {
      statusCode: 413,
      code: 'PDF_SUPERA_LIMITE',
    });
  }
  return contenido;
}

function errorCompraNoEncontrada() {
  return new ErrorAplicacion('Compra no encontrada', {
    statusCode: 404,
    code: 'COMPRA_NO_ENCONTRADA',
  });
}

function calcularPeriodo(mes) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes || '')) {
    throw new ErrorAplicacion('El mes debe tener formato YYYY-MM', {
      statusCode: 422,
      code: 'MES_INVALIDO',
    });
  }
  const [anio, numeroMes] = mes.split('-').map(Number);
  const siguienteMes = new Date(Date.UTC(anio, numeroMes, 1));
  return {
    desde: `${mes}-01 00:00:00`,
    hasta: `${siguienteMes.toISOString().slice(0, 10)} 00:00:00`,
  };
}

function crearServicioCompras(repository, generadoresPdf = {}, inventarioService = null) {
  const pdfCompra = generadoresPdf.generarPdfCompra || generarPdfCompra;
  const pdfPeriodo = generadoresPdf.generarPdfPeriodo || generarPdfPeriodo;

  function adjuntarMeta(data, meta = {}) {
    return {
      data,
      meta,
    };
  }

  return {
    async listar(filtros = {}) {
      const resultado = await repository.listar({
        estado: filtros.estado || undefined,
        page: Number(filtros.page || 1),
        limit: Number(filtros.limit || 10),
        q: (filtros.q || '').trim(),
        proveedor: (filtros.proveedor || '').trim(),
        desde: filtros.desde,
        hasta: filtros.hasta,
      });
      return adjuntarMeta(
        resultado.data.map(crearCompra),
        resultado.meta
      );
    },

    async obtener(id) {
      const fila = await repository.obtenerPorId(Number(id));
      if (!fila) {
        throw errorCompraNoEncontrada();
      }
      return adjuntarMeta(crearCompra(fila));
    },

    async crear(datos, usuario) {
      const proveedor = await repository.obtenerProveedor(Number(datos.id_proveedor));
      if (!proveedor) {
        throw new ErrorAplicacion('El proveedor no existe', {
          statusCode: 422,
          code: 'PROVEEDOR_NO_EXISTE',
        });
      }
      if (Number(proveedor.estado) !== 1) {
        throw new ErrorAplicacion('No se pueden registrar compras a un proveedor inactivo', {
          statusCode: 409,
          code: 'PROVEEDOR_INACTIVO',
        });
      }
      const ids = datos.productos.map((linea) => Number(linea.id_producto));
      if (new Set(ids).size !== ids.length) {
        throw new ErrorAplicacion('Un producto no puede repetirse en la misma compra', {
          statusCode: 422,
          code: 'PRODUCTO_REPETIDO',
        });
      }
      const productos = await repository.obtenerProductos(ids);
      const inexistentes = ids.filter((id) => !productos.some((p) => Number(p.id) === id));
      if (inexistentes.length > 0) {
        throw new ErrorAplicacion('Uno o más productos no existen', {
          statusCode: 422,
          code: 'PRODUCTO_NO_EXISTE',
          details: { productos: inexistentes },
        });
      }
      const lineas = datos.productos.map((linea) => {
        const cantidad = Number(linea.cantidad);
        const costo = Number(linea.costo_unitario);
        return {
          id_producto: Number(linea.id_producto),
          cantidad,
          costo_unitario: costo,
          subtotal: Math.round(cantidad * costo * 100) / 100,
        };
      });
      const total = lineas.reduce((suma, linea) => suma + linea.subtotal, 0);

      const idCompra = await repository.ejecutarTransaccion(async (conexion) => {
        const codigo = await repository.generarCodigo(conexion);
        const id = await repository.crear({
          codigo,
          total,
          id_proveedor: Number(datos.id_proveedor),
          metodo_pago: datos.metodo_pago,
          fecha_compra: datos.fecha_compra,
          id_usuario: usuario.id,
        }, conexion);
        for (const linea of lineas) {
          await repository.crearDetalle({ ...linea, id_compra: id, fecha_compra: datos.fecha_compra }, conexion);
          await repository.actualizarCostoProducto(linea.id_producto, linea.costo_unitario, conexion);
          await inventarioService.registrarEntrada({
            idProducto: linea.id_producto,
            cantidad: linea.cantidad,
            motivo: `Compra ${codigo}`,
            idUsuario: usuario.id,
            conexion,
          });
        }
        return id;
      });
      return crearCompra(await repository.obtenerPorId(idCompra));
    },

    async anular(id, datos, usuario) {
      const fila = await repository.obtenerPorId(Number(id));
      if (!fila) {
        throw errorCompraNoEncontrada();
      }
      if (fila.estado === 'anulada') {
        throw new ErrorAplicacion('La compra ya está anulada', {
          statusCode: 409,
          code: 'COMPRA_YA_ANULADA',
        });
      }
      await repository.ejecutarTransaccion(async (conexion) => {
        if (!await repository.marcarAnulada({ id: Number(id), motivo: datos.motivo }, conexion)) {
          throw new ErrorAplicacion('La compra ya está anulada', {
            statusCode: 409,
            code: 'COMPRA_YA_ANULADA',
          });
        }
        for (const detalle of fila.detalles || []) {
          await inventarioService.revertirEntrada({
            idProducto: Number(detalle.id_producto),
            cantidad: Number(detalle.cantidad),
            motivo: `Anulación compra ${fila.codigo}`,
            idUsuario: usuario.id,
            conexion,
          });
        }
      });
      return crearCompra(await repository.obtenerPorId(Number(id)));
    },

    async generarPdf(id) {
      const fila = await repository.obtenerPorId(Number(id));
      if (!fila) {
        throw errorCompraNoEncontrada();
      }
      const compra = crearCompra(fila);
      return {
        nombre: `compra-${compra.id_compra}.pdf`,
        contenido: validarTamanoPdf(await pdfCompra(compra)),
      };
    },

    async generarReporteMensual(mes) {
      const periodo = calcularPeriodo(mes);
      const filas = await repository.listarDelPeriodo(periodo);
      const compras = filas.map(crearCompra);
      const total = compras.reduce((suma, compra) => suma + compra.total, 0);
      return {
        nombre: `compras-${mes}.pdf`,
        contenido: validarTamanoPdf(await pdfPeriodo({ mes, compras, total })),
      };
    },
  };
}

module.exports = {
  crearServicioCompras,
  calcularPeriodo,
};
