/**
 * Controlador de Ventas
 * Recepción de solicitudes y respuestas con formato {ok, data, meta, error}.
 */

const {
  crearVentaService,
  agregarProductosVentaService,
  quitarProductosVentaService,
  confirmarVentaService,
  anularVentaService,
  listarVentasService,
  obtenerVentaPorIdService,
  facturarPedidoService,
  obtenerVentasIndicadoresService,
  obtenerVentasPorCategoriaService
} = require('./ventas.service');

const { success, error, created } = require('../../utils/response');

function permitirRoles(req, res, roles) {
  if (roles.includes(req.usuario.rol)) return true;
  error(res, 403, 'ACCESS_DENIED', 'No tiene permiso para realizar esta operación');
  return false;
}

/**
 * POST /api/v1/ventas — Crear una venta (HU-95)
 */
async function crearVentaController(req, res, next) {
  try {
    const datosVenta = req.body;
    const idVendedor = req.usuario.id;
    const venta = await crearVentaService(datosVenta, idVendedor);
    return created(res, venta);
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/v1/ventas/:id/confirmacion — Confirmar venta (HU-95)
 */
async function confirmarVentaController(req, res, next) {
  try {
    const { id } = req.params;
    const idVendedor = req.usuario.id;
    const venta = await confirmarVentaService(parseInt(id), idVendedor);
    return success(res, venta);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/ventas/:id/comprobante.pdf — Comprobante PDF (HU-95)
 */
async function obtenerComprobanteController(req, res, next) {
  try {
    if (!permitirRoles(req, res, ['Administrador', 'Vendedor'])) return;
    const { id } = req.params;
    // TODO: Implementar generación de PDF (pendiente librería PDF y TBD-02)
    return error(res, 501, 'NOT_IMPLEMENTED', 'Generación de comprobante PDF pendiente');
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/ventas/:id/productos — Agregar productos (HU-96)
 */
async function agregarProductosController(req, res, next) {
  try {
    const { id } = req.params;
    const productos = req.body.productos || req.body;
    const idVendedor = req.usuario.id;
    const venta = await agregarProductosVentaService(parseInt(id), productos, idVendedor);
    return success(res, venta);
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/v1/ventas/:id/productos/:idProducto — Quitar producto (HU-97)
 */
async function quitarProductoController(req, res, next) {
  try {
    const { id, idProducto } = req.params;
    const venta = await quitarProductosVentaService(parseInt(id), parseInt(idProducto));
    return success(res, venta);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/ventas — Listar y buscar ventas (HU-98, HU-99)
 */
async function listarVentasController(req, res, next) {
  try {
    if (!permitirRoles(req, res, ['Administrador', 'Vendedor'])) return;
    const filtros = {
      page: req.query.page,
      limit: req.query.limit,
      desde: req.query.desde,
      hasta: req.query.hasta,
      cliente: req.query.cliente,
      estado: req.query.estado,
      q: req.query.q
    };
    const resultado = await listarVentasService(filtros);
    return success(res, resultado.data, resultado.meta);
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/v1/ventas/:id/anulacion — Anular venta (HU-101)
 */
async function anularVentaController(req, res, next) {
  try {
    if (!permitirRoles(req, res, ['Administrador'])) return;
    const { id } = req.params;
    const { motivo } = req.body;
    const idUsuario = req.usuario.id;
    const venta = await anularVentaService(parseInt(id), motivo, idUsuario);
    return success(res, venta);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/ventas/:id — Detalle de venta (HU-102)
 */
async function obtenerVentaController(req, res, next) {
  try {
    if (!permitirRoles(req, res, ['Administrador', 'Vendedor'])) return;
    const { id } = req.params;
    const venta = await obtenerVentaPorIdService(parseInt(id));
    if (!venta) {
      return error(res, 404, 'VENTA_NO_ENCONTRADA', 'Venta no encontrada');
    }
    return success(res, venta);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/reportes/ventas — Reporte de ventas PDF/XLSX (HU-100, HU-102)
 */
async function reporteVentasController(req, res, next) {
  try {
    if (!permitirRoles(req, res, ['Administrador'])) return;
    const { desde, hasta, cliente, formato, campos } = req.query;
    // TODO: Implementar generación de reporte PDF/Excel
    return error(res, 501, 'NOT_IMPLEMENTED', 'Reporte de ventas pendiente de implementar');
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/pedidos/:id/venta — Facturar un pedido (HU-103)
 */
async function facturarPedidoController(req, res, next) {
  try {
    const { id } = req.params;
    const idVendedor = req.usuario.id;
    const resultado = await facturarPedidoService(parseInt(id), idVendedor);
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  crearVentaController,
  confirmarVentaController,
  obtenerComprobanteController,
  agregarProductosController,
  quitarProductoController,
  listarVentasController,
  anularVentaController,
  obtenerVentaController,
  reporteVentasController,
  facturarPedidoController
};
