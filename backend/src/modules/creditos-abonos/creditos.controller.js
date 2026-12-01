/**
 * Controlador de Créditos
 * Recepción de solicitudes y respuestas con formato {ok, data, meta, error}.
 */

const {
  crearCreditoService,
  listarCreditosService,
  obtenerCreditoPorIdService,
  cambiarEstadoCreditoService,
  anularCreditoService,
  obtenerMisCreditosService,
  obtenerCreditosPorVencerService,
  obtenerCreditosVencidosService,
  registrarRecordatorioService
} = require('./creditos.service');

const { success, error, created } = require('../../utils/response');

/**
 * POST /api/v1/creditos — Crear un crédito (HU-80)
 */
async function crearCreditoController(req, res, next) {
  try {
    const datosCredito = req.body;
    const Usuario_id = req.usuario.id;
    const rol = req.usuario.rol;
    const credito = await crearCreditoService(datosCredito, Usuario_id, rol);
    return created(res, credito);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/creditos — Listar créditos (HU-81, HU-82)
 */
async function listarCreditosController(req, res, next) {
  try {
    const filtros = {
      page: req.query.page,
      limit: req.query.limit,
      estado: req.query.estado,
      sort: req.query.sort,
      criterio: req.query.criterio,
      q: req.query.q
    };
    const rol = req.usuario.rol;
    const vendedorId = req.usuario.id;
    const resultado = await listarCreditosService(filtros, rol, vendedorId);
    return success(res, resultado.data, resultado.meta);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/creditos/:id — Detalle de crédito (HU-83)
 */
async function obtenerCreditoController(req, res, next) {
  try {
    const { id } = req.params;
    const credito = await obtenerCreditoPorIdService(parseInt(id), req.usuario.rol, req.usuario.id);
    if (!credito) {
      return error(res, 404, 'CREDITO_NO_ENCONTRADO', 'Crédito no encontrado');
    }
    return success(res, credito);
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/v1/creditos/:id/estado — Cambiar estado de crédito (HU-84)
 */
async function cambiarEstadoCreditoController(req, res, next) {
  try {
    const { id } = req.params;
    const { estado, motivo } = req.body;
    const Usuario_id = req.usuario.id;
    const rol = req.usuario.rol;
    const credito = await cambiarEstadoCreditoService(parseInt(id), estado, motivo, Usuario_id, rol);
    return success(res, credito);
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/v1/creditos/:id/anulacion — Anular crédito (HU-85)
 */
async function anularCreditoController(req, res, next) {
  try {
    const { id } = req.params;
    const { motivo_anulacion } = req.body;
    const Usuario_id = req.usuario.id;
    const rol = req.usuario.rol;
    const credito = await anularCreditoService(parseInt(id), motivo_anulacion, Usuario_id, rol);
    return success(res, credito);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/clientes/me/creditos — Mis créditos (HU-86)
 */
async function obtenerMisCreditosController(req, res, next) {
  try {
    const idCliente = req.usuario.id;
    const filtros = {
      page: req.query.page,
      limit: req.query.limit,
      q: req.query.q,
      formato: req.query.formato
    };
    const resultado = await obtenerMisCreditosService(parseInt(idCliente), filtros, req.usuario.rol);
    return success(res, resultado.data, resultado.meta);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/creditos/por-vencer — Créditos por vencer (HU-94)
 */
async function obtenerCreditosPorVencerController(req, res, next) {
  try {
    const dias = parseInt(req.query.dias) || 5;
    const creditos = await obtenerCreditosPorVencerService(dias, req.usuario.rol);
    return success(res, creditos);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/creditos/:id/recordatorio — Registrar recordatorio (HU-94)
 */
async function registrarRecordatorioController(req, res, next) {
  try {
    const { id } = req.params;
    const Usuario_id = req.usuario.id;
    const resultado = await registrarRecordatorioService(parseInt(id), Usuario_id);
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  crearCreditoController,
  listarCreditosController,
  obtenerCreditoController,
  cambiarEstadoCreditoController,
  anularCreditoController,
  obtenerMisCreditosController,
  obtenerCreditosPorVencerController,
  registrarRecordatorioController
};
