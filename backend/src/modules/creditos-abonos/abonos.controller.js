/**
 * Controlador de Abonos
 * Recepción de solicitudes y respuestas con formato {ok, data, meta, error}.
 */

const {
  registrarAbonoBodega,
  verificarAbonoService,
  listarAbonosService,
  obtenerAbonoPorIdService,
  anularAbonoService,
  obtenerAbonosPendientesService
} = require('./abonos.service');

const { success, error, created } = require('../../utils/response');

/**
 * POST /api/v1/pedidos/:id/abonos — Registrar abono por bodega (HU-87)
 */
async function registrarAbonoBodegaController(req, res, next) {
  try {
    const { id } = req.params;
    const datosAbono = { ...req.body, id_pedido: parseInt(id) };
    const Usuario_id = req.usuario.id;
    const abono = await registrarAbonoBodega(datosAbono, Usuario_id);
    return created(res, abono);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/clientes/me/pedidos/:id/abonos — Registrar abono como cliente (HU-88)
 */
async function registrarAbonoClienteController(req, res, next) {
  try {
    if (req.usuario.rol !== 'Cliente') {
      return error(res, 403, 'ACCESS_DENIED', 'Este recurso está disponible solo para el Cliente');
    }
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
 * PATCH /api/v1/abonos/:id/verificacion — Verificar/rechazar abono (HU-88)
 */
async function verificarAbonoController(req, res, next) {
  try {
    const { id } = req.params;
    const { estado, motivo } = req.body;
    const Usuario_id = req.usuario.id;
    const abono = await verificarAbonoService(parseInt(id), estado, motivo, Usuario_id);
    return success(res, abono);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/abonos — Listar abonos (HU-89, HU-90)
 */
async function listarAbonosController(req, res, next) {
  try {
    const filtros = {
      page: req.query.page,
      limit: req.query.limit,
      cliente: req.query.cliente,
      estado: req.query.estado,
      q: req.query.q
    };
    const rol = req.usuario.rol;
    const usuarioId = req.usuario.id;
    const resultado = await listarAbonosService(filtros, rol, usuarioId);
    return success(res, resultado.data, resultado.meta);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/clientes/me/abonos — Mis abonos (HU-89)
 */
async function obtenerMisAbonosController(req, res, next) {
  try {
    const filtros = {
      page: req.query.page,
      limit: req.query.limit,
      cliente: req.usuario.id,
      estado: req.query.estado,
      q: req.query.q
    };
    const rol = req.usuario.rol;
    const usuarioId = req.usuario.id;
    const resultado = await listarAbonosService(filtros, rol, usuarioId);
    return success(res, resultado.data, resultado.meta);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/abonos/:id — Detalle de abono (HU-91)
 */
async function obtenerAbonoController(req, res, next) {
  try {
    const { id } = req.params;
    const abono = await obtenerAbonoPorIdService(parseInt(id), req.usuario.rol, req.usuario.id);
    if (!abono) {
      return error(res, 404, 'ABONO_NO_ENCONTRADO', 'Abono no encontrado');
    }
    return success(res, abono);
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/v1/abonos/:id/anulacion — Anular abono (HU-92)
 */
async function anularAbonoController(req, res, next) {
  try {
    const { id } = req.params;
    const { motivo_anulacion } = req.body;
    const Usuario_id = req.usuario.id;
    const abono = await anularAbonoService(
      parseInt(id), motivo_anulacion, Usuario_id, req.usuario.rol
    );
    return success(res, abono);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/abonos/:id/pdf — PDF de abono (HU-93)
 */
async function obtenerPdfAbonoController(req, res, next) {
  try {
    const { id } = req.params;
    // TODO: Implementar generación de PDF (pendiente librería PDF y TBD-02)
    return error(res, 501, 'NOT_IMPLEMENTED', 'Generación de PDF de abono pendiente de implementar');
  } catch (err) {
    next(err);
  }
}

module.exports = {
  registrarAbonoBodegaController,
  registrarAbonoClienteController,
  verificarAbonoController,
  listarAbonosController,
  obtenerMisAbonosController,
  obtenerAbonoController,
  anularAbonoController,
  obtenerPdfAbonoController
};
