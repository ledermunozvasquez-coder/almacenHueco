/**
 * Middleware centralizado de manejo de errores.
 * Todas las respuestas de error conservan la estructura { ok, data, meta, error }.
 */

function errorHandler(err, req, res, next) {
  console.error('Error interno:', err.message);

  let statusCode = 500;
  let errorCode = 'INTERNAL_SERVER_ERROR';
  let message = 'Error interno del servidor';
  let details = null;

  if (err.statusCode) {
    statusCode = err.statusCode;
    errorCode = err.errorCode || 'ERROR';
    message = err.message || 'Error';
    details = err.details || null;
  } else if (err.code === 'ER_DUP_ENTRY') {
    statusCode = 409;
    errorCode = 'DUPLICATE_ENTRY';
    message = 'Ya existe un registro con ese valor único';
    details = err.message;
  } else if (err.code === 'ER_NO_REFERENCED_ROW') {
    statusCode = 400;
    errorCode = 'FOREIGN_KEY_VIOLATION';
    message = 'Referencia a un registro inexistente';
    details = err.message;
  } else if (err.code === 'ER_ROW_IS_REFERENCED') {
    statusCode = 409;
    errorCode = 'REFERENCED_ROW';
    message = 'No se puede eliminar: el registro tiene dependencias';
    details = err.message;
  }

  res.status(statusCode).json({
    ok: false,
    data: null,
    meta: null,
    error: {
      code: errorCode,
      message,
      details: process.env.NODE_ENV === 'development' ? details : null,
    },
  });
}

module.exports = { errorHandler };
