const ErrorAplicacion = require('../utils/error-aplicacion');
const { crearCredito } = require('../models/credito.model');
const { crearAbono } = require('../models/abono.model');

const CAMPOS_CREDITO_PENDIENTES = [
  'Credito.codigo',
  'Credito.dia_pago',
  'Credito.fecha_inicio',
  'Credito.condiciones',
  'Credito.motivo_anulacion',
  'Credito.id_otorgado_por',
  'Clientes.id_vendedor_asignado para alcance del Vendedor',
  'Clientes.Usuario_id para acceso propio del cliente',
  'Pedidos.Credito_id para asociar pedidos a crédito',
];

const CAMPOS_ABONO_PENDIENTES = [
  'Abonos.codigo',
  'Abonos.id_pedido',
  'Abonos.id_cliente',
  'Abonos.soporte_url',
  'Abonos.estado',
  'Abonos.registrado_por',
  'Abonos.nota_credito',
  'Pedidos.saldo y Pedidos.total_abonado',
  'Clientes.id_vendedor_asignado para limitar visibilidad',
  'Clientes.Usuario_id para acceso propio del cliente',
];

function errorPendiente(operacion, pendientes) {
  return new ErrorAplicacion(
    'La operación requiere columnas o relaciones que no existen en schema.sql',
    {
      statusCode: 501,
      code: 'ESQUEMA_CREDITOS_ABONOS_PENDIENTE',
      details: {
        operacion,
        pendientes: pendientes || [
          ...CAMPOS_CREDITO_PENDIENTES,
          ...CAMPOS_ABONO_PENDIENTES,
        ],
      },
    }
  );
}

function errorNoEncontrado(entidad) {
  const esCredito = entidad === 'crédito';
  return new ErrorAplicacion(
    esCredito ? 'Crédito no encontrado' : 'Abono no encontrado',
    {
      statusCode: 404,
      code: esCredito ? 'CREDITO_NO_ENCONTRADO' : 'ABONO_NO_ENCONTRADO',
    }
  );
}

function crearServicioCreditosAbonos(repository) {
  function adjuntarMeta(data, meta, camposNoDisponibles) {
    return {
      data,
      meta: {
        ...meta,
        campos_no_disponibles: camposNoDisponibles,
      },
    };
  }

  return {
    async listarCreditos(filtros = {}) {
      if (filtros.criterio === 'codigo') {
        throw errorPendiente('buscar_credito_por_codigo', ['Credito.codigo']);
      }
      const resultado = await repository.listarCreditos({
        page: Number(filtros.page || 1),
        limit: Number(filtros.limit || 10),
        q: (filtros.q || '').trim(),
        estado: filtros.estado,
        sort: filtros.sort || 'fecha',
        order: filtros.order || 'desc',
      });
      return adjuntarMeta(
        resultado.data.map(crearCredito),
        resultado.meta,
        CAMPOS_CREDITO_PENDIENTES
      );
    },

    async obtenerCredito(id) {
      const fila = await repository.obtenerCreditoPorId(Number(id));
      if (!fila) throw errorNoEncontrado('crédito');
      return adjuntarMeta(
        crearCredito(fila),
        undefined,
        CAMPOS_CREDITO_PENDIENTES
      );
    },

    async cambiarEstadoCredito(id, estado) {
      if (!['habilitado', 'vencido', 'finalizado'].includes(estado)) {
        throw new ErrorAplicacion('El estado del crédito no es válido', {
          statusCode: 422,
          code: 'ESTADO_CREDITO_INVALIDO',
        });
      }
      const credito = await repository.obtenerCreditoPorId(Number(id));
      if (!credito) throw errorNoEncontrado('crédito');
      if (estado === 'finalizado' && Number(credito.saldo_pendiente) !== 0) {
        throw new ErrorAplicacion(
          'No se puede finalizar un crédito con saldo pendiente',
          {
            statusCode: 409,
            code: 'CREDITO_CON_SALDO',
            details: { saldo_pendiente: Number(credito.saldo_pendiente) },
          }
        );
      }
      if (credito.estado_credito === estado) {
        return { id_credito: Number(id), estado };
      }
      if (!await repository.actualizarEstadoCredito(Number(id), estado)) {
        throw errorNoEncontrado('crédito');
      }
      return { id_credito: Number(id), estado };
    },

    async listarAbonos(filtros = {}) {
      if (filtros.estado !== undefined && filtros.estado !== '') {
        throw errorPendiente('filtrar_abonos_por_estado', ['Abonos.estado']);
      }
      const resultado = await repository.listarAbonos({
        page: Number(filtros.page || 1),
        limit: Number(filtros.limit || 10),
        q: (filtros.q || '').trim(),
        cliente: (filtros.cliente || '').trim(),
        desde: filtros.desde,
        hasta: filtros.hasta,
      });
      return adjuntarMeta(
        resultado.data.map(crearAbono),
        resultado.meta,
        CAMPOS_ABONO_PENDIENTES
      );
    },

    async obtenerAbono(id) {
      const fila = await repository.obtenerAbonoPorId(Number(id));
      if (!fila) throw errorNoEncontrado('abono');
      return adjuntarMeta(
        crearAbono(fila),
        undefined,
        CAMPOS_ABONO_PENDIENTES
      );
    },

    async crearCredito() {
      throw errorPendiente('crear_credito', CAMPOS_CREDITO_PENDIENTES);
    },
    async anularCredito() {
      throw errorPendiente('anular_credito', CAMPOS_CREDITO_PENDIENTES);
    },
    async listarCreditosPropios() {
      throw errorPendiente('listar_creditos_propios', [
        'Clientes.Usuario_id para asociar la sesión a un cliente',
      ]);
    },
    async registrarAbono() {
      throw errorPendiente('registrar_abono', CAMPOS_ABONO_PENDIENTES);
    },
    async registrarAbonoPropio() {
      throw errorPendiente('registrar_abono_propio', CAMPOS_ABONO_PENDIENTES);
    },
    async verificarAbono() {
      throw errorPendiente('verificar_abono', CAMPOS_ABONO_PENDIENTES);
    },
    async listarAbonosPropios() {
      throw errorPendiente('listar_abonos_propios', [
        'Clientes.Usuario_id para asociar la sesión a un cliente',
      ]);
    },
    async anularAbono() {
      throw errorPendiente('anular_abono', CAMPOS_ABONO_PENDIENTES);
    },
    async generarPdfAbono() {
      throw errorPendiente('generar_pdf_abono', CAMPOS_ABONO_PENDIENTES);
    },
    async listarCreditosPorVencer() {
      throw errorPendiente('listar_creditos_por_vencer', [
        'Credito.dia_pago y Credito.fecha_inicio',
      ]);
    },
    async enviarRecordatorio() {
      throw errorPendiente('enviar_recordatorio', [
        'Credito.dia_pago y Credito.fecha_inicio',
        'Servicio de notificaciones (TBD-02)',
      ]);
    },
  };
}

module.exports = {
  crearServicioCreditosAbonos,
  CAMPOS_CREDITO_PENDIENTES,
  CAMPOS_ABONO_PENDIENTES,
  errorPendiente,
};
