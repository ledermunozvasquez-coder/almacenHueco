const ErrorAplicacion = require('../utils/error-aplicacion');
const { crearVenta } = require('../models/venta.model');
const {
  generarPdfVentas,
  generarExcelVentas,
} = require('../utils/reporte-ventas');

const CAMPOS_NO_DISPONIBLES = [
  'Ventas.subtotal',
  'Ventas.iva (TBD-03/TBD-04)',
  'Ventas.id_vendedor',
  'Ventas.id_pedido',
  'Ventas.motivo_anulacion',
  'Detalle_Venta.costo_unitario',
];
const CAMPOS_REPORTE = [
  'id_venta',
  'codigo',
  'id_cliente',
  'cliente',
  'documento_cliente',
  'fecha',
  'total',
  'pago',
  'saldo_pendiente',
  'tipo_transaccion',
  'metodo_pago',
  'estado',
];
const TAMANO_MAXIMO_ARCHIVO = 10 * 1024 * 1024;

function errorPendiente(operacion, pendientes = CAMPOS_NO_DISPONIBLES) {
  return new ErrorAplicacion(
    'La operación requiere columnas o reglas que no existen en schema.sql',
    {
      statusCode: 501,
      code: 'ESQUEMA_VENTAS_PENDIENTE',
      details: { operacion, pendientes },
    }
  );
}

function validarArchivo(contenido, formato) {
  if (!Buffer.isBuffer(contenido) && !(contenido instanceof Uint8Array)) {
    throw new ErrorAplicacion('El generador produjo un archivo inválido', {
      statusCode: 500,
      code: 'ARCHIVO_VENTAS_INVALIDO',
    });
  }
  if (contenido.length > TAMANO_MAXIMO_ARCHIVO) {
    throw new ErrorAplicacion('El reporte supera el tamaño máximo de 10 MB', {
      statusCode: 413,
      code: 'REPORTE_VENTAS_SUPERA_LIMITE',
    });
  }
  return Buffer.from(contenido);
}

function crearServicioVentas(repository, generadores = {}) {
  const pdfVentas = generadores.generarPdfVentas || generarPdfVentas;
  const excelVentas = generadores.generarExcelVentas || generarExcelVentas;

  function adjuntarMeta(data, meta = {}) {
    return {
      data,
      meta: {
        ...meta,
        campos_no_disponibles: CAMPOS_NO_DISPONIBLES,
        total_origen: 'Ventas.valor_total',
        fecha_usada: 'Ventas.fecha_creacion',
      },
    };
  }

  function normalizarFiltros(filtros = {}) {
    return {
      q: (filtros.q || '').trim(),
      estado: filtros.estado,
      desde: filtros.desde,
      hasta: filtros.hasta,
      cliente: (filtros.cliente || '').trim(),
      fecha: filtros.fecha,
    };
  }

  return {
    async listar(filtros = {}) {
      const resultado = await repository.listar({
        ...normalizarFiltros(filtros),
        page: Number(filtros.page || 1),
        limit: Number(filtros.limit || 10),
      });
      return adjuntarMeta(
        resultado.data.map(crearVenta),
        resultado.meta
      );
    },

    async obtener(id) {
      const fila = await repository.obtenerPorId(Number(id));
      if (!fila) {
        throw new ErrorAplicacion('Venta no encontrada', {
          statusCode: 404,
          code: 'VENTA_NO_ENCONTRADA',
        });
      }
      return adjuntarMeta(crearVenta(fila));
    },

    async generarReporte(filtros = {}) {
      const formato = filtros.formato;
      if (!['pdf', 'xlsx'].includes(formato)) {
        throw new ErrorAplicacion('El formato debe ser pdf o xlsx', {
          statusCode: 422,
          code: 'FORMATO_REPORTE_INVALIDO',
        });
      }
      const campos = typeof filtros.campos === 'string'
        ? filtros.campos.split(',').map((campo) => campo.trim()).filter(Boolean)
        : [];
      if (formato === 'xlsx') {
        if (campos.length === 0) {
          throw new ErrorAplicacion('Debe seleccionar al menos un campo para exportar', {
            statusCode: 422,
            code: 'CAMPOS_REPORTE_REQUERIDOS',
          });
        }
        const ausentes = campos.filter((campo) => !CAMPOS_REPORTE.includes(campo));
        if (ausentes.length > 0) {
          throw errorPendiente('exportar_campos_no_disponibles', ausentes);
        }
      }
      const ventas = (await repository.listarParaReporte(
        normalizarFiltros(filtros)
      )).map(crearVenta);
      const total = ventas.reduce((suma, venta) => suma + venta.total, 0);

      if (formato === 'pdf') {
        const contenido = validarArchivo(
          await pdfVentas({ ventas, total }),
          formato
        );
        return { nombre: 'reporte-ventas.pdf', tipo: 'application/pdf', contenido };
      }
      if (formato === 'xlsx') {
        const contenido = validarArchivo(
          await excelVentas({ ventas, campos }),
          formato
        );
        return {
          nombre: 'reporte-ventas.xlsx',
          tipo: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          contenido,
        };
      }
    },

    async crear() {
      throw errorPendiente('crear_venta', [
        ...CAMPOS_NO_DISPONIBLES,
        'Producto.stock_reservado para validar existencia disponible',
        'TBD-03/TBD-04: régimen y tarifa tributaria por definir',
      ]);
    },
    async confirmar() {
      throw errorPendiente('confirmar_venta', [
        ...CAMPOS_NO_DISPONIBLES,
        'Producto.stock_reservado para validar salida de inventario',
        'Movimiento_Inventario requiere registrar la operación dentro de la transacción',
      ]);
    },
    async agregarProducto() {
      throw errorPendiente('agregar_producto_venta', [
        'Ventas.estado para distinguir borradores de ventas confirmadas',
        'Producto.stock_reservado para validar disponibilidad',
        ...CAMPOS_NO_DISPONIBLES,
      ]);
    },
    async quitarProducto() {
      throw errorPendiente('quitar_producto_venta', [
        'Ventas.estado para distinguir borradores de ventas confirmadas',
        ...CAMPOS_NO_DISPONIBLES,
      ]);
    },
    async anular() {
      throw errorPendiente('anular_venta', [
        'Ventas.motivo_anulacion',
        'Ventas.id_vendedor o campo equivalente de auditoría',
        'Producto.stock_reservado para revertir inventario con seguridad',
      ]);
    },
    async generarComprobante() {
      throw errorPendiente('generar_comprobante_venta', [
        'TBD-03/TBD-04: régimen tributario y alcance del comprobante legal',
        ...CAMPOS_NO_DISPONIBLES,
      ]);
    },
    async facturarPedido() {
      throw errorPendiente('facturar_pedido', [
        'Ventas.id_pedido',
        'Ventas.subtotal y Ventas.iva',
        'Producto.stock_reservado para evitar doble descuento de inventario',
        'Pedidos.saldo y Pedidos.metodo_pago para comprobar pago/crédito',
        'TBD-03/TBD-04: régimen y tarifa tributaria por definir',
      ]);
    },
  };
}

module.exports = {
  crearServicioVentas,
  CAMPOS_NO_DISPONIBLES,
  CAMPOS_REPORTE,
  errorPendiente,
};
