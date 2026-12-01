const { validationResult } = require('express-validator');
const {
  validarVentasComparativo,
  validarParetoProductos,
  validarVentasCategoria,
  validarComprasGanancias,
} = require('../src/modules/desempeno/indicadores.validator');

async function erroresDeValidacion(validadores, query) {
  const req = { query, body: {}, params: {}, headers: {} };
  for (const validador of validadores) {
    await validador.run(req);
  }
  return validationResult(req).array();
}

describe('Validadores Spec 012', () => {
  test('acepta meses válidos y exige al menos dos periodos mensuales distintos', async () => {
    expect(await erroresDeValidacion(validarVentasComparativo, {
      periodos: ['2024-02', '2024-03'],
      vendedor: '12',
    })).toHaveLength(0);

    expect(await erroresDeValidacion(validarVentasComparativo, {
      periodos: ['2024-02'],
    })).not.toHaveLength(0);
    expect(await erroresDeValidacion(validarVentasComparativo, {
      periodos: ['2024-02', '2024-02'],
    })).not.toHaveLength(0);
    expect(await erroresDeValidacion(validarVentasComparativo, {
      periodos: ['2026-W48', '2026-11'],
    })).not.toHaveLength(0);
    expect(await erroresDeValidacion(validarVentasComparativo, {
      periodos: ['2024-13', '2025-01'],
    })).not.toHaveLength(0);
  });

  test('valida fechas calendario exactas e incluye coherencia de rango', async () => {
    expect(await erroresDeValidacion(validarVentasCategoria, {
      desde: '2024-02-29',
      hasta: '2024-03-01',
    })).toHaveLength(0);

    expect(await erroresDeValidacion(validarParetoProductos, {
      desde: '2026-02-29',
      hasta: '2026-03-01',
    })).not.toHaveLength(0);
    expect(await erroresDeValidacion(validarVentasCategoria, {
      desde: '2026-09-30',
      hasta: '2026-09-01',
    })).not.toHaveLength(0);
  });

  test('valida el mes requerido y el identificador de vendedor', async () => {
    expect(await erroresDeValidacion(validarComprasGanancias, {
      mes: '2024-02',
    })).toHaveLength(0);
    expect(await erroresDeValidacion(validarComprasGanancias, {
      mes: '2024-2',
    })).not.toHaveLength(0);
    expect(await erroresDeValidacion(validarParetoProductos, {
      vendedor: '0',
    })).not.toHaveLength(0);
  });
});
