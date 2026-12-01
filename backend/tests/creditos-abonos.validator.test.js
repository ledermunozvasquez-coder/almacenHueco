const { validationResult } = require('express-validator');
const {
  validarCrearAbono,
  validarVerificarAbono
} = require('../src/modules/creditos-abonos/abonos.validator');
const {
  validarCrearCredito,
  validarCambiarEstadoCredito
} = require('../src/modules/creditos-abonos/creditos.validator');

async function validar(cadenas, req) {
  await Promise.all(cadenas.map(cadena => cadena.run(req)));
  return validationResult(req).array();
}

describe('Validadores de Créditos y Abonos', () => {
  test('rechaza montos negativos en abonos', async () => {
    const errores = await validar(validarCrearAbono, {
      body: { monto: -1, metodo_pago: 'efectivo' },
      query: {},
      params: {}
    });

    expect(errores.some(error => error.msg === 'Monto debe ser mayor a 0')).toBe(true);
  });

  test('rechaza cupos negativos en créditos', async () => {
    const errores = await validar(validarCrearCredito, {
      body: {
        Clientes_id: 1,
        cupo_maximo: -1,
        cuotas: 1,
        fecha_inicio: '2025-01-01',
        plazo_meses: 1
      },
      query: {},
      params: {}
    });

    expect(errores.some(error => error.msg === 'Cupo máximo debe ser mayor a 0')).toBe(true);
  });

  test('valida plazo_meses, día de pago y condiciones sin exigir el alias físico cuotas', async () => {
    const req = {
      body: {
        Clientes_id: 1,
        cupo_maximo: 5000000,
        fecha_inicio: '2025-01-01',
        plazo_meses: 12,
        condiciones: 'Pago mensual',
        dia_pago: 5
      },
      query: {},
      params: {}
    };

    expect(await validar(validarCrearCredito, req)).toHaveLength(0);
  });

  test('no permite anular un crédito mediante el cambio genérico de estado', async () => {
    const errores = await validar(validarCambiarEstadoCredito, {
      body: { estado: 'anulado' },
      query: {},
      params: { id: '1' }
    });

    expect(errores.some(error => error.path === 'estado')).toBe(true);
  });

  test('exige motivo al rechazar un abono pendiente', async () => {
    const errores = await validar(validarVerificarAbono, {
      body: { estado: 'anulado' },
      query: {},
      params: { id: '1' }
    });

    expect(errores.some(error => error.msg === 'Motivo requerido para rechazar abono')).toBe(true);
  });
});
