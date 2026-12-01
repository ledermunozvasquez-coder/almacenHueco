/**
 * Controlador de Pedidos
 * Recepción de solicitudes y respuestas con formato {ok, data, meta, error}.
 * No contiene SQL ni reglas de negocio.
 */

const {
  crearPedido,
  agregarProductosPedido,
  quitarProductoPedido,
  cambiarEstadoPedido,
  anularPedidoService,
  registrarEnvioPedido,
  listarPedidosService,
  obtenerPedidoPorIdService,
  obtenerPedidosVencidosService,
  anularPedidoVencido,
  obtenerPedidosPorVencerService,
  buscarPedidosService
} = require('./pedidos.service');

const { success, error, created } = require('../../utils/response');

function permitirRoles(req, res, roles) {
  if (roles.includes(req.usuario.rol)) return true;
  error(res, 403, 'ACCESS_DENIED', 'No tiene permiso para realizar esta operación');
  return false;
}

/**
 * POST /api/v1/pedidos — Crear un pedido (HU-67, HU-68)
 */
async function crearPedidoController(req, res, next) {
  try {
    if (!permitirRoles(req, res, ['Administrador', 'Vendedor'])) return;
    const pedido = await crearPedido({
      ...req.body,
      Usuario_id: req.usuario.id
    });
    return created(res, pedido, null, 201);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/clientes/me/pedidos — Hacer un pedido como cliente (HU-68)
 *
 * La operación queda bloqueada hasta que el módulo 008 defina cómo se obtiene
 * el cliente asociado al usuario autenticado.
 */
async function hacerPedidoClienteController(req, res, next) {
  try {
    if (!permitirRoles(req, res, ['Cliente'])) return;
    return error(
      res,
      501,
      'CLIENTE_NO_VINCULADO',
      'No se puede asociar el usuario autenticado con un cliente: falta definir el contrato con el módulo 008'
    );
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/pedidos/:id/productos — Agregar productos (HU-69)
 */
async function agregarProductosController(req, res, next) {
  try {
    const { id } = req.params;
    const { productos } = req.body;
    const Usuario_id = req.usuario.id;
    const pedido = await agregarProductosPedido(parseInt(id), productos, Usuario_id);
    return success(res, pedido);
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/v1/pedidos/:id/productos/:idProducto — Quitar producto (HU-70)
 */
async function quitarProductoController(req, res, next) {
  try {
    const { id, idProducto } = req.params;
    const Usuario_id = req.usuario.id;
    const pedido = await quitarProductoPedido(parseInt(id), parseInt(idProducto), Usuario_id);
    return success(res, pedido);
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/v1/pedidos/:id/estado — Cambiar estado (HU-71)
 */
async function cambiarEstadoController(req, res, next) {
  try {
    const { id } = req.params;
    const { estado } = req.body;
    const Usuario_id = req.usuario.id;
    const pedido = await cambiarEstadoPedido(parseInt(id), estado, Usuario_id);
    return success(res, pedido);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/pedidos — Listar pedidos (HU-72, HU-73)
 */
async function listarPedidosController(req, res, next) {
  try {
    if (!permitirRoles(req, res, ['Administrador', 'Vendedor'])) return;
    const filtros = {
      page: req.query.page,
      limit: req.query.limit,
      estado: req.query.estado,
      q: req.query.q,
      desde: req.query.desde,
      hasta: req.query.hasta,
      cliente: req.query.cliente
    };
    const resultado = await listarPedidosService(filtros);
    return success(res, resultado.data, resultado.meta);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/clientes/me/pedidos — Pedidos del cliente autenticado (HU-72)
 */
async function obtenerMisPedidosController(req, res, next) {
  try {
    if (!permitirRoles(req, res, ['Cliente'])) return;
    return error(
      res,
      501,
      'CLIENTE_NO_VINCULADO',
      'No se puede asociar el usuario autenticado con un cliente: falta definir el contrato con el módulo 008'
    );
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/pedidos/:id — Detalle de pedido (HU-74)
 */
async function obtenerPedidoController(req, res, next) {
  try {
    if (!permitirRoles(req, res, ['Administrador', 'Vendedor'])) return;
    const { id } = req.params;
    const pedido = await obtenerPedidoPorIdService(parseInt(id));
    if (!pedido) {
      return error(res, 404, 'PEDIDO_NO_ENCONTRADO', 'Pedido no encontrado');
    }
    return success(res, pedido);
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/v1/pedidos/:id/anulacion — Anular pedido (HU-75)
 */
async function anularPedidoController(req, res, next) {
  try {
    const { id } = req.params;
    const { motivo_anulacion } = req.body;
    const Usuario_id = req.usuario.id;
    const pedido = await anularPedidoService(parseInt(id), motivo_anulacion, Usuario_id);
    return success(res, pedido);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/pedidos/:id/pdf — PDF de pedido (HU-76)
 */
async function obtenerPdfPedidoController(req, res, next) {
  try {
    if (!permitirRoles(req, res, ['Administrador', 'Vendedor'])) return;
    const { id } = req.params;
    // TODO: Implementar generación de PDF (pendiente librería PDF y TBD-02)
    return error(res, 501, 'NOT_IMPLEMENTED', 'Generación de PDF pendiente de implementar');
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/pedidos/por-vencer — Alertas de pedidos por vencer (HU-77)
 */
async function obtenerPedidosPorVencerController(req, res, next) {
  try {
    if (!permitirRoles(req, res, ['Administrador'])) return;
    const horas = parseInt(req.query.horas) || 2;
    const pedidos = await obtenerPedidosPorVencerService(horas);
    return success(res, pedidos);
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/v1/pedidos/:id/envio — Registrar envío (HU-78)
 */
async function registrarEnvioController(req, res, next) {
  try {
    if (!permitirRoles(req, res, ['Administrador', 'Vendedor'])) return;
    const { id } = req.params;
    const { transportadora, numero_guia } = req.body;
    const Usuario_id = req.usuario.id;
    const pedido = await registrarEnvioPedido(parseInt(id), transportadora, numero_guia, Usuario_id);
    return success(res, pedido);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/reportes/pedidos — Informe de pedidos (HU-79)
 */
async function informePedidosController(req, res, next) {
  try {
    if (!permitirRoles(req, res, ['Administrador'])) return;
    const { desde, hasta, formato } = req.query;
    // TODO: Implementar informe con filtros y exportación PDF/Excel
    return error(res, 501, 'NOT_IMPLEMENTED', 'Informe de pedidos pendiente de implementar');
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/pedidos/vencidos — Ejecutar anulación automática (HU-77, tarea programada)
 */
async function ejecutarAnulacionAutomaticaController(req, res, next) {
  try {
    if (!permitirRoles(req, res, ['Administrador'])) return;
    const pool = require('../../config/db').pool;
    const [vencidos] = await pool.query(
      `SELECT id FROM Pedidos WHERE estado = 'confirmado' AND metodo_pago != 'credito'
       AND saldo > 0 AND fecha_vencimiento IS NOT NULL AND fecha_vencimiento < NOW()`
    );
    const Usuario_id = req.usuario.id;
    const anulados = [];
    for (const p of vencidos) {
      await anularPedidoVencido(p.id, Usuario_id);
      anulados.push(p.id);
    }
    return success(res, { anulados, total: anulados.length });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  crearPedidoController,
  hacerPedidoClienteController,
  agregarProductosController,
  quitarProductoController,
  cambiarEstadoController,
  listarPedidosController,
  obtenerMisPedidosController,
  obtenerPedidoController,
  anularPedidoController,
  obtenerPdfPedidoController,
  obtenerPedidosPorVencerController,
  registrarEnvioController,
  informePedidosController,
  ejecutarAnulacionAutomaticaController
};
