/**
 * Controlador de Permisos (catálogo) — Spec 001
 * Recepción de solicitudes y respuestas con formato {ok, data, meta, error}.
 */

const { listarPermisos } = require('./roles.service');
const { success } = require('../../utils/response');

async function listarPermisosController(req, res, next) {
  try {
    const resultado = await listarPermisos({
      page: req.query.page,
      limit: req.query.limit,
      q: req.query.q,
    });
    return success(res, resultado.data, resultado.meta);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listarPermisosController,
};
