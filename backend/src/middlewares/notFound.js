/**
 * Handler 404 para rutas no encontradas.
 * Responde con el sobre uniforme { ok, data, meta, error }.
 */

function notFound(req, res) {
  return res.status(404).json({
    ok: false,
    data: null,
    meta: null,
    error: {
      code: 'NOT_FOUND',
      message: 'Ruta no encontrada',
      details: `El endpoint ${req.method} ${req.originalUrl} no existe`,
    },
  });
}

module.exports = { notFound };
