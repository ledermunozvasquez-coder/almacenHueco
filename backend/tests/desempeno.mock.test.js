/**
 * Pruebas unitarias con mocks — Spec 012: Desempeño organizacional
 * NO requieren conexión a MySQL. Se simulan los repositorios para probar
 * los indicadores del tablero, el control de acceso (RN-24) y los casos límite.
 */

jest.mock('../src/modules/desempeno/indicadores.repository', () => ({
  obtenerVentasComparativo: jest.fn(),
  obtenerParetoProductos: jest.fn(),
  obtenerVentasPorCategoria: jest.fn(),
  obtenerComprasGanancias: jest.fn(),
}));

const {
  obtenerVentasComparativo,
  obtenerParetoProductos,
  obtenerVentasPorCategoria,
  obtenerComprasGanancias,
} = require('../src/modules/desempeno/indicadores.repository');

const {
  obtenerVentasComparativoService,
  obtenerParetoProductosService,
  obtenerVentasPorCategoriaService,
  obtenerComprasGananciasService,
} = require('../src/modules/desempeno/indicadores.service');

function resetMocks() {
  jest.clearAllMocks();
}

describe('Spec 012 — Desempeño organizacional (mocks, sin MySQL)', () => {
  beforeEach(resetMocks);

  describe('RN-24 — Solo Administrador accede a indicadores', () => {
    test('ventas-comparativo rechaza rol no Administrador (403)', async () => {
      await expect(obtenerVentasComparativoService(['2026-11'], null, 'Vendedor'))
        .rejects.toMatchObject({ statusCode: 403, errorCode: 'ACCESS_DENIED' });
    });

    test('pareto-productos rechaza rol no Administrador (403)', async () => {
      await expect(obtenerParetoProductosService('2026-09-01', '2026-09-30', null, null, 'Vendedor'))
        .rejects.toMatchObject({ statusCode: 403, errorCode: 'ACCESS_DENIED' });
    });

    test('ventas-categoria rechaza rol no Administrador (403)', async () => {
      await expect(obtenerVentasPorCategoriaService('2026-09-01', '2026-09-30', 'Vendedor'))
        .rejects.toMatchObject({ statusCode: 403, errorCode: 'ACCESS_DENIED' });
    });

    test('compras-ganancias rechaza rol no Administrador (403)', async () => {
      await expect(obtenerComprasGananciasService('2026-09', 'Vendedor'))
        .rejects.toMatchObject({ statusCode: 403, errorCode: 'ACCESS_DENIED' });
    });
  });

  describe('obtenerVentasComparativoService (HU-104)', () => {
    test('compara ventas de dos periodos con variación porcentual', async () => {
      obtenerVentasComparativo.mockResolvedValue([
        { periodo: '2026-10', vendedor_id: 1, vendedor_nombre: 'Ana', total_vendido: 1000000, cantidad_ventas: 10 },
        { periodo: '2026-11', vendedor_id: 1, vendedor_nombre: 'Ana', total_vendido: 1200000, cantidad_ventas: 12 },
      ]);

      const resultado = await obtenerVentasComparativoService(['2026-10', '2026-11'], 1, 'Administrador');

      expect(obtenerVentasComparativo).toHaveBeenCalledWith(['2026-10', '2026-11'], 1);
      expect(resultado.periodos).toHaveLength(2);
      expect(resultado.periodos[1].variacion_porcentual).toBe(20); // (1.2M-1M)/1M * 100
      expect(resultado.resumen.total_ventas).toBe(2200000);
    });

    test('incluye meses sin ventas y evita división por cero', async () => {
      obtenerVentasComparativo.mockResolvedValue([
        { periodo: '2026-11', vendedor_id: 1, vendedor_nombre: 'Ana', total_vendido: 500000, cantidad_ventas: 5 },
      ]);

      const resultado = await obtenerVentasComparativoService(
        ['2026-10', '2026-11'], null, 'Administrador'
      );

      expect(resultado.periodos[0].total).toBe(0);
      expect(resultado.periodos[1].variacion_porcentual).toBe('N/A');
    });

    test('rechaza periodos insuficientes o con formato inválido', async () => {
      await expect(
        obtenerVentasComparativoService(['2026-13', '2026-11'], null, 'Administrador')
      ).rejects.toMatchObject({ statusCode: 422, errorCode: 'VALIDATION_ERROR' });
      await expect(
        obtenerVentasComparativoService(['2026-11'], null, 'Administrador')
      ).rejects.toMatchObject({ statusCode: 422, errorCode: 'VALIDATION_ERROR' });
      expect(obtenerVentasComparativo).not.toHaveBeenCalled();
    });
  });

  describe('obtenerParetoProductosService (HU-105)', () => {
    test('retorna productos con rotación e indicador de pareto (80%)', async () => {
      obtenerParetoProductos.mockResolvedValue({
        totalGeneral: 1000000,
        productos: [
          { producto_id: 1, producto_nombre: 'Producto A', valor_vendido: 700000, unidades_vendidas: 20, existencia_actual: 100, rotacion: 0.2, en_pareto: true, acumulado: 700000 },
          { producto_id: 2, producto_nombre: 'Producto B', valor_vendido: 200000, unidades_vendidas: 5, existencia_actual: 50, rotacion: 0.1, en_pareto: true, acumulado: 900000 },
          { producto_id: 3, producto_nombre: 'Producto C', valor_vendido: 100000, unidades_vendidas: 2, existencia_actual: 30, rotacion: 0.067, en_pareto: false, acumulado: 1000000 },
        ],
      });

      const resultado = await obtenerParetoProductosService('2026-09-01', '2026-09-30', null, null, 'Administrador');

      expect(resultado.totalGeneral).toBe(1000000);
      expect(resultado.productos).toHaveLength(3);
      expect(resultado.productos.filter(p => p.en_pareto)).toHaveLength(2);
    });

    test('formato pdf responde como no implementado mientras siga TBD-02', async () => {
      obtenerParetoProductos.mockResolvedValue({ totalGeneral: 0, productos: [] });

      await expect(
        obtenerParetoProductosService(
          '2026-09-01', '2026-09-30', null, 'pdf', 'Administrador'
        )
      ).rejects.toMatchObject({
        statusCode: 501,
        errorCode: 'FEATURE_UNAVAILABLE',
      });
    });

    test('rechaza rango invertido y vendedor no entero', async () => {
      await expect(
        obtenerParetoProductosService(
          '2026-09-30', '2026-09-01', null, null, 'Administrador'
        )
      ).rejects.toMatchObject({ statusCode: 422 });
      await expect(
        obtenerParetoProductosService(
          '2026-09-01', '2026-09-30', '1x', null, 'Administrador'
        )
      ).rejects.toMatchObject({ statusCode: 422 });
      expect(obtenerParetoProductos).not.toHaveBeenCalled();
    });
  });

  describe('obtenerVentasPorCategoriaService (HU-106)', () => {
    test('agrupa ventas por categoría con unidades y valor', async () => {
      obtenerVentasPorCategoria.mockResolvedValue([
        { categoria_id: 1, categoria_nombre: 'Camisetas', unidades_vendidas: 30, valor_total: 750000 },
        { categoria_id: 2, categoria_nombre: 'Jeans', unidades_vendidas: 10, valor_total: 687500 },
      ]);

      const resultado = await obtenerVentasPorCategoriaService('2026-09-01', '2026-09-30', 'Administrador');

      expect(resultado).toHaveLength(2);
      expect(resultado[0].categoria_nombre).toBe('Camisetas');
      expect(resultado[0].unidades_vendidas).toBe(30);
    });
  });

  describe('obtenerComprasGananciasService (HU-107)', () => {
    test('muestra compras del mes, ganancia bruta y categorías por existencia', async () => {
      obtenerComprasGanancias.mockResolvedValue({
        mes: '2026-09',
        ventas_mes: 1000000,
        compras_mes: 400000,
        costo_vendido_mes: 300000,
        ganancia_bruta_mes: 700000,
        comparativa_3_meses: [{ mes: '2026-06', total_mes: 800000 }],
        categorias_por_existencia: [{ categoria_id: 1, categoria_nombre: 'Camisetas', unidades_existencia: 100 }],
      });

      const resultado = await obtenerComprasGananciasService('2026-09', 'Administrador');

      expect(resultado.ganancia_bruta_mes).toBe(700000);
      expect(resultado.compras_mes).toBe(400000);
      expect(resultado.categorias_por_existencia).toHaveLength(1);
    });

    test('mes sin datos muestra ceros', async () => {
      obtenerComprasGanancias.mockResolvedValue({
        mes: '2026-01', ventas_mes: 0, compras_mes: 0, costo_vendido_mes: 0,
        ganancia_bruta_mes: 0, comparativa_3_meses: [], categorias_por_existencia: [],
      });

      const resultado = await obtenerComprasGananciasService('2026-01', 'Administrador');

      expect(resultado.ventas_mes).toBe(0);
      expect(resultado.ganancia_bruta_mes).toBe(0);
    });

    test('rechaza mes que no corresponde a un mes real', async () => {
      await expect(
        obtenerComprasGananciasService('2026-13', 'Administrador')
      ).rejects.toMatchObject({ statusCode: 422, errorCode: 'VALIDATION_ERROR' });
      expect(obtenerComprasGanancias).not.toHaveBeenCalled();
    });
  });
});
