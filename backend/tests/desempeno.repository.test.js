jest.mock('../src/config/db', () => ({
  pool: { query: jest.fn() },
}));

const { pool } = require('../src/config/db');
const {
  obtenerVentasComparativo,
  obtenerParetoProductos,
  obtenerVentasPorCategoria,
  obtenerComprasGanancias,
} = require('../src/modules/desempeno/indicadores.repository');

describe('Repositorio de indicadores (mock MySQL)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('no consulta cuando no hay periodos', async () => {
    await expect(obtenerVentasComparativo([], null)).resolves.toEqual([]);
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('limita ventas por meses completos con parámetros y excluye anuladas', async () => {
    pool.query
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[], []]);

    await obtenerVentasComparativo(['2026-09', '2026-10'], null);

    const [sql, params] = pool.query.mock.calls[1];
    expect(sql).toContain("UPPER(v.estado) = 'CONFIRMADA'");
    expect(sql).toContain('v.fecha_creacion < ?');
    expect(sql).not.toContain('v.id_vendedor');
    expect(params).toEqual([
      '2026-09-01', '2026-10-01', '2026-10-01', '2026-11-01',
    ]);
  });

  test('informa que el filtro por vendedor depende de una migración pendiente', async () => {
    pool.query.mockResolvedValueOnce([[], []]);

    await expect(
      obtenerVentasComparativo(['2026-09', '2026-10'], 2)
    ).rejects.toMatchObject({
      statusCode: 501,
      errorCode: 'INDICATOR_UNAVAILABLE',
    });
    expect(pool.query).toHaveBeenCalledTimes(1);
  });

  test('aplica el filtro por vendedor junto con los periodos si la columna existe', async () => {
    pool.query
      .mockResolvedValueOnce([[{ 1: 1 }], []])
      .mockResolvedValueOnce([[], []]);

    await obtenerVentasComparativo(['2026-09', '2026-10'], 2);

    const [sql, params] = pool.query.mock.calls[1];
    expect(sql).toContain('AND v.id_vendedor = ?');
    expect(params).toEqual([
      '2026-09-01', '2026-10-01', '2026-10-01', '2026-11-01', 2,
    ]);
  });

  test('trata hasta como día inclusivo en consultas por rango', async () => {
    pool.query.mockResolvedValueOnce([[], []]);

    await obtenerVentasPorCategoria('2026-09-01', '2026-09-30');

    const [sql, params] = pool.query.mock.calls[0];
    expect(sql).toContain('v.fecha_creacion < DATE_ADD(?, INTERVAL 1 DAY)');
    expect(params).toEqual(['2026-09-01 00:00:00', '2026-09-30 00:00:00']);
    expect(sql).toContain("UPPER(v.estado) = 'CONFIRMADA'");
    expect(sql).not.toMatch(/\b(INSERT|UPDATE|DELETE)\b/i);
  });

  test('devuelve una lista vacía cuando no hay ventas por categoría', async () => {
    pool.query.mockResolvedValueOnce([[], []]);

    await expect(obtenerVentasPorCategoria()).resolves.toEqual([]);
  });

  test('Pareto incluye el producto que supera el umbral del 80%', async () => {
    pool.query.mockResolvedValueOnce([[
      { producto_id: 1, valor_vendido: '70', unidades_vendidas: '7', existencia_actual: 20 },
      { producto_id: 2, valor_vendido: '20', unidades_vendidas: '2', existencia_actual: 10 },
      { producto_id: 3, valor_vendido: '10', unidades_vendidas: '1', existencia_actual: 5 },
    ], []]);

    const resultado = await obtenerParetoProductos('2026-09-01', '2026-09-30', null);

    expect(resultado.productos.map((producto) => producto.en_pareto))
      .toEqual([true, true, false]);
    expect(resultado.productos[0].rotacion).toBeNull();
    expect(pool.query.mock.calls[0][0]).toContain(
      'v.fecha_creacion < DATE_ADD(?, INTERVAL 1 DAY)'
    );
    expect(pool.query.mock.calls[0][1])
      .toEqual(['2026-09-01 00:00:00', '2026-09-30 00:00:00']);
  });

  test('calcula compras, costo, ganancia y comparativa de los tres meses anteriores', async () => {
    pool.query
      .mockResolvedValueOnce([[
        { mes: '2026-06', total_mes: '100' },
        { mes: '2026-09', total_mes: '300' },
      ], []])
      .mockResolvedValueOnce([[
        { mes: '2026-06', costo_vendido_mes: '40' },
        { mes: '2026-09', costo_vendido_mes: '120' },
      ], []])
      .mockResolvedValueOnce([[{ total_compras: '50', cantidad_compras: 1 }], []])
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[
        { categoria_id: 1, categoria_nombre: 'Camisetas', unidades_existencia: '8' },
      ], []]);

    const resultado = await obtenerComprasGanancias('2026-09');

    expect(resultado.ventas_mes).toBe(300);
    expect(resultado.compras_mes).toBe(50);
    expect(resultado.ganancia_bruta_mes).toBe(180);
    expect(resultado.comparativa_3_meses).toHaveLength(3);
    expect(resultado.comparativa_3_meses[0]).toMatchObject({
      mes: '2026-06',
      total_mes: 100,
      costo_vendido_mes: 40,
      ganancia_bruta_mes: 60,
    });
    expect(pool.query.mock.calls[0][1]).toEqual(['2026-06-01', '2026-10-01']);
    expect(pool.query.mock.calls[1][1]).toEqual(['2026-06-01', '2026-10-01']);
    expect(pool.query.mock.calls[2][1]).toEqual(['2026-09-01', '2026-10-01']);
  });

  test('propaga errores de consultas', async () => {
    const dbError = new Error('database unavailable');
    pool.query.mockRejectedValueOnce(dbError);

    await expect(obtenerVentasPorCategoria()).rejects.toBe(dbError);
  });
});
