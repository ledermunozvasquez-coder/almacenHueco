/**
 * Middleware de validación de entrada usando express-validator.
 * Valida los datos recibidos en el cuerpo y parámetros de las solicitudes.
 */

const { validationResult } = require('express-validator');

function validarCampos(req, res, next) {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    const details = errores.array().map((e) => ({
      campo: e.param,
      mensaje: e.msg,
      valor: e.value,
    }));
    return res.status(422).json({
      ok: false,
      data: null,
      meta: null,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Error de validación en los campos',
        details,
      },
    });
  }
  next();
}

module.exports = { validarCampos };
