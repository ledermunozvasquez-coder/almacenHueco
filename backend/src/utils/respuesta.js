/**
 * Constructor del sobre de respuesta de la API.
 * Formato uniforme: { ok, data, meta, error }.
 */

function exito(res, datos, meta = null, codigoHttp = 200) {
  return res.status(codigoHttp).json({
    ok: true,
    data: datos,
    meta,
    error: null,
  });
}

function creado(res, datos, meta = null) {
  return exito(res, datos, meta, 201);
}

function error(res, codigoHttp, codigoError, mensaje, detalles = null) {
  return res.status(codigoHttp).json({
    ok: false,
    data: null,
    meta: null,
    error: {
      codigo: codigoError,
      mensaje,
      detalles,
    },
  });
}

function noContenido(res) {
  return res.status(204).json({
    ok: true,
    data: null,
    meta: null,
    error: null,
  });
}

/**
 * Construye el objeto meta para respuestas paginadas.
 * @param {number} pagina
 * @param {number} limite
 * @param {number} total
 * @returns {object}
 */
function construirMeta(pagina, limite, total) {
  const pag = parseInt(pagina, 10) || 1;
  const lim = parseInt(limite, 10) || 10;
  return {
    page: pag,
    limit: lim,
    total: parseInt(total, 10) || 0,
    totalPages: Math.ceil((parseInt(total, 10) || 0) / lim),
  };
}

module.exports = {
  exito,
  creado,
  error,
  noContenido,
  construirMeta,
};
