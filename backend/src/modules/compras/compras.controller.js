/**
 * Controlador de Compras — Spec 007
 * Formato {ok, data, meta, error}. No contiene SQL ni reglas de negocio.
 */

const {
  crearCompraService,
  listarComprasService,
  obtenerCompraService,
  anularCompraService,
} = require('./compras.service');

const { success, created } = require('../../utils/response');
const { generarPdfCompra } = require('./compras.reportes.service');

async function crearCompraController(req, res, next) {
  try {
    const resultado = await crearCompraService(req.body, req.usuario && req.usuario.id);
    return created(res, resultado, null, 201);
  } catch (err) {
    next(err);
  }
}

async function listarComprasController(req, res, next) {
  try {
    const resultado = await listarComprasService({
      page: req.query.page,
      limit: req.query.limit,
      estado: req.query.estado,
      q: req.query.q,
      proveedor: req.query.proveedor,
      desde: req.query.desde,
      hasta: req.query.hasta,
    });
    return success(res, resultado.data, resultado.meta);
  } catch (err) {
    next(err);
  }
}

async function obtenerCompraController(req, res, next) {
  try {
    const compra = await obtenerCompraService(parseInt(req.params.id, 10));
    return success(res, compra);
  } catch (err) {
    next(err);
  }
}

async function anularCompraController(req, res, next) {
  try {
    const resultado = await anularCompraService(
      parseInt(req.params.id, 10),
      req.body.motivo_anulacion,
      req.usuario && req.usuario.id
    );
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

async function obtenerPdfCompraController(req, res, next) {
  try {
    const pdf = await generarPdfCompra(parseInt(req.params.id, 10));
    res.setHeader('Content-Type', pdf.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${pdf.filename}"`);
    return res.status(200).send(pdf.buffer);
  } catch (err) {
    next(err);
  }
}

async function reporteComprasController(req, res, next) {
  try {
    const err = new Error(
      'El reporte mensual no está disponible hasta que el estado de anulación de las compras sea persistido en la base de datos'
    );
    err.statusCode = 501;
    err.errorCode = 'ESTADO_COMPRA_PENDIENTE_MIGRACION';
    throw err;
  } catch (err) {
    next(err);
  }
}

module.exports = {
  crearCompraController,
  listarComprasController,
  obtenerCompraController,
  anularCompraController,
  obtenerPdfCompraController,
  reporteComprasController,
};
