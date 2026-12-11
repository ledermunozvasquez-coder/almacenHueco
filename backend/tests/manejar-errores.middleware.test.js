const test = require('node:test');
const assert = require('node:assert/strict');
const ErrorAplicacion = require('../src/utils/error-aplicacion');
const manejarErrores = require('../src/middlewares/manejar-errores.middleware');

function respuestaFalsa() {
  return {
    headersSent: false,
    statusCode: null,
    cuerpo: null,
    status(codigo) { this.statusCode = codigo; return this; },
    json(cuerpo) { this.cuerpo = cuerpo; return this; },
  };
}

test('los errores de API externa 502/503/504 conservan mensaje, código y detalles en el sobre', () => {
  const originalError = console.error;
  console.error = () => {};
  try {
    for (const [status, code] of [[502, 'API_EXTERNA_NO_DISPONIBLE'], [503, 'API_EXTERNA_NO_DISPONIBLE'], [504, 'API_EXTERNA_TIEMPO_AGOTADO']]) {
      const res = respuestaFalsa();
      manejarErrores(new ErrorAplicacion('Fallo externo', { statusCode: status, code, details: { modulo: 'nominatim' } }), {}, res, () => {});
      assert.equal(res.statusCode, status);
      assert.deepEqual(res.cuerpo, {
        ok: false,
        data: null,
        meta: null,
        error: { code, message: 'Fallo externo', details: { modulo: 'nominatim' } },
      });
    }
  } finally {
    console.error = originalError;
  }
});

test('los errores no controlados se ocultan como 500 genérico', () => {
  const originalError = console.error;
  console.error = () => {};
  try {
    const res = respuestaFalsa();
    manejarErrores(new Error('SQL roto con datos sensibles'), {}, res, () => {});
    assert.equal(res.statusCode, 500);
    assert.equal(res.cuerpo.error.code, 'ERROR_INTERNO');
    assert.equal(res.cuerpo.error.message, 'Error interno del servidor');
    assert.equal(res.cuerpo.error.details, null);
  } finally {
    console.error = originalError;
  }
});
