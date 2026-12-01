jest.mock('../src/config/db', () => ({
  pool: { query: jest.fn() },
}));

const { pool } = require('../src/config/db');
const {
  listarProductos,
  obtenerProductoPorId,
  catalogo,
  cambiarEstadoProducto,
} = require('../src/modules/productos/productos.repository');

describe('Repositorio de productos — filtros y protección de costos', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('filtra inactivos y no selecciona costo si no está autorizado', async () => {
    pool.query
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[{ total: 0 }], []]);

    await listarProductos({ page: 1, limit: 10, estado: '0' });

    const [sql, params] = pool.query.mock.calls[0];
    expect(sql).toContain('AND p.estado = ?');
    expect(sql).not.toContain('p.precio_compra');
    expect(params).toEqual([0, 10, 0]);
  });

  test('detalle no expone precio_compra a quien no tiene permiso de costos', async () => {
    pool.query.mockResolvedValueOnce([[], []]);

    await obtenerProductoPorId(3);

    const sql = pool.query.mock.calls[0][0];
    expect(sql).not.toContain('p.precio_compra');
    expect(sql).toContain('NULL AS motivo_inactivacion');
  });

  test('el catálogo activo incluye productos agotados para marcarlos', async () => {
    pool.query
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[{ total: 0 }], []]);

    await catalogo({ page: 1, limit: 10 });

    const sql = pool.query.mock.calls[0][0];
    expect(sql).toContain('WHERE p.estado = 1');
    expect(sql).not.toContain('AND i.cantidad > 0');
  });

  test('no cambia estado si el motivo no se puede persistir', async () => {
    await expect(cambiarEstadoProducto(3, 0, 'Descontinuado')).rejects.toMatchObject({
      statusCode: 501,
      errorCode: 'CAMBIO_ESTADO_PRODUCTO_PENDIENTE_MIGRACION',
    });
    expect(pool.query).not.toHaveBeenCalled();
  });
});
