/**
 * Helper para construir respuestas uniformes con la estructura { ok, data, meta, error }.
 */

function success(res, data, meta = null, statusCode = 200) {
  return res.status(statusCode).json({
    ok: true,
    data,
    meta,
    error: null,
  });
}

function error(res, statusCode, errorCode, message, details = null) {
  return res.status(statusCode).json({
    ok: false,
    data: null,
    meta: null,
    error: {
      code: errorCode,
      message,
      details,
    },
  });
}

function created(res, data, meta = null) {
  return success(res, data, meta, 201);
}

function noContent(res) {
  return res.status(204).json({
    ok: true,
    data: null,
    meta: null,
    error: null,
  });
}

module.exports = { success, error, created, noContent };
