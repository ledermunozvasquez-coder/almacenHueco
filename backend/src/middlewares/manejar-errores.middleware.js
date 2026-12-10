const ErrorAplicacion = require('../utils/error-aplicacion');
const { responderError } = require('../utils/respuesta-api');

function manejarErrores(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error.type === 'entity.parse.failed') {
    return responderError(res, 400, {
      code: 'JSON_INVALIDO',
      message: 'El cuerpo de la solicitud contiene JSON inválido',
    });
  }

  const statusCode = error instanceof ErrorAplicacion
    ? error.statusCode
    : Number.isInteger(error.status) && error.status >= 400 && error.status < 600
      ? error.status
      : 500;
  // 502/503/504 provienen de dependencias externas (API de envíos, base de datos):
  // su mensaje y detalles son seguros y útiles para el cliente.
  const ESTADOS_EXPUESTOS = [501, 502, 503, 504];
  const esErrorExpuesto = error instanceof ErrorAplicacion
    && (statusCode < 500 || ESTADOS_EXPUESTOS.includes(statusCode));

  if (statusCode >= 500) {
    console.error(error);
  }

  return responderError(res, statusCode, {
    code: error instanceof ErrorAplicacion
      ? error.code
      : statusCode === 500
        ? 'ERROR_INTERNO'
        : 'SOLICITUD_INVALIDA',
    message: esErrorExpuesto
      ? error.message
      : statusCode >= 500
        ? 'Error interno del servidor'
        : 'La solicitud no es válida',
    details: esErrorExpuesto ? error.details : null,
  });
}

module.exports = manejarErrores;
