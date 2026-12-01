const ErrorAplicacion = require('../utils/error-aplicacion');
const { crearPedido } = require('../models/pedido.model');

const CAMPOS_PEDIDO_PENDIENTES = [
  'Pedidos.metodo_pago',
  'Pedidos.fecha_confirmacion',
  'Pedidos.subtotal',
  'Pedidos.iva',
  'Pedidos.total',
  'Pedidos.total_abonado',
  'Pedidos.saldo',
  'Pedidos.requiere_envio',
  'Pedidos.transportadora',
  'Pedidos.numero_guia',
  'Pedidos.motivo_anulacion',
  'Producto.stock_reservado',
  'Detalle_pedido.UNIQUE(Pedidos_id, Producto_id)',
  'Clientes.id_usuario para asociar pedidos propios del cliente',
  'Abonos.id_pedido para asociar abonos a pedidos',
];

function errorPendiente(operacion, pendientes = CAMPOS_PEDIDO_PENDIENTES) {
  return new ErrorAplicacion(
    'La operación requiere columnas o relaciones que no existen en schema.sql',
    {
      statusCode: 501,
      code: 'ESQUEMA_PEDIDOS_PENDIENTE',
      details: { operacion, pendientes },
    }
  );
}

function errorNoEncontrado() {
  return new ErrorAplicacion('Pedido no encontrado', {
    statusCode: 404,
    code: 'PEDIDO_NO_ENCONTRADO',
  });
}

function crearServicioPedidos(repository) {
  function adjuntarMeta(data, meta = {}) {
    return {
      data,
      meta: {
        ...meta,
        campos_no_disponibles: CAMPOS_PEDIDO_PENDIENTES,
        total_origen: 'Suma de Detalle_pedido.precio_total',
      },
    };
  }

  return {
    async listar(filtros = {}) {
      const resultado = await repository.listar({
        page: Number(filtros.page || 1),
        limit: Number(filtros.limit || 10),
        q: (filtros.q || '').trim(),
        estado: filtros.estado,
        desde: filtros.desde,
        hasta: filtros.hasta,
        cliente: (filtros.cliente || '').trim(),
      });
      return adjuntarMeta(resultado.data.map(crearPedido), resultado.meta);
    },

    async obtener(id) {
      const fila = await repository.obtenerPorId(Number(id));
      if (!fila) throw errorNoEncontrado();
      return adjuntarMeta(crearPedido(fila));
    },

    async crear() { throw errorPendiente('crear_pedido'); },
    async crearPropio() {
      throw errorPendiente('crear_pedido_cliente', [
        ...CAMPOS_PEDIDO_PENDIENTES,
        'Clientes.autorizacion_datos para alta segura',
        'Clientes.Usuario_id para vincular identidad autenticada',
      ]);
    },
    async listarPropios() {
      throw errorPendiente('listar_pedidos_propios', [
        'Clientes.Usuario_id para vincular identidad autenticada',
      ]);
    },
    async agregarProducto() { throw errorPendiente('agregar_producto'); },
    async quitarProducto() { throw errorPendiente('quitar_producto'); },
    async cambiarEstado() { throw errorPendiente('cambiar_estado'); },
    async anular() { throw errorPendiente('anular_pedido'); },
    async generarPdf() { throw errorPendiente('generar_pdf_completo'); },
    async listarPorVencer() {
      throw errorPendiente('listar_pedidos_por_vencer', [
        'Pedidos.metodo_pago y Pedidos.saldo para excluir pagados y créditos',
      ]);
    },
    async enviar() { throw errorPendiente('registrar_envio'); },
    async generarReporte() {
      throw errorPendiente('generar_reporte', [
        'Pedidos.fecha_confirmacion para calcular tiempos de entrega',
        'Pedidos.motivo_anulacion para distinguir anulaciones por vencimiento',
      ]);
    },
  };
}

module.exports = {
  crearServicioPedidos,
  CAMPOS_PEDIDO_PENDIENTES,
  errorPendiente,
};
