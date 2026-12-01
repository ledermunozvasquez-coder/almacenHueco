const mockQuery = jest.fn();

jest.mock('../src/config/db', () => ({
  pool: { query: (...args) => mockQuery(...args) },
}));

const { anularCompra, listarCompras } = require('../src/modules/compras/compras.repository');

describe('Repositorio de compras con esquema actual', () => {
  beforeEach(() => {
    mockQuery.mockReset();
  });

  test('rechaza filtrar por estado no persistido antes de consultar', async () => {
    await expect(listarCompras({ estado: 'anulada' })).rejects.toMatchObject({
      statusCode: 501,
      errorCode: 'ESTADO_COMPRA_PENDIENTE_MIGRACION',
    });
    expect(mockQuery).not.toHaveBeenCalled();
  });

  test('no altera inventario si el estado de anulación no se puede persistir', async () => {
    mockQuery
      .mockResolvedValueOnce([[
        { id_compra: 1, codigo: 'COMP-000001', total: 100, id_proveedor: 2 },
      ], []])
      .mockResolvedValueOnce([[
        { Producto_id: 3, cantidad: 1 },
      ], []]);

    await expect(anularCompra(1)).rejects.toMatchObject({
      statusCode: 501,
      errorCode: 'ANULACION_COMPRA_PENDIENTE_MIGRACION',
    });

    expect(mockQuery).toHaveBeenCalledTimes(2);
  });
});
