const mockQuery = jest.fn();

jest.mock('../src/config/db', () => ({
  pool: { query: mockQuery }
}));

const {
  listarVentas,
  obtenerVentasParaIndicadores,
  obtenerVentasPorCategoria
} = require('../src/modules/ventas/ventas.repository');

describe('Consultas del repositorio de Ventas', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockQuery.mockImplementation(async sql => (
      sql.includes('COUNT(*)') ? [[{ total: 0 }], []] : [[], []]
    ));
  });

  test.each([
    ['listarVentas', () => listarVentas({ desde: '2025-01-01', hasta: '2025-01-31' })],
    ['obtenerVentasParaIndicadores', () => obtenerVentasParaIndicadores('2025-01-01', '2025-01-31')],
    ['obtenerVentasPorCategoria', () => obtenerVentasPorCategoria('2025-01-01', '2025-01-31')]
  ])('%s incluye el día final', async (nombre, consulta) => {
    await consulta();

    const consultaPrincipal = mockQuery.mock.calls[0][0];
    expect(consultaPrincipal).toContain('DATE_ADD(?, INTERVAL 1 DAY)');
    if (nombre !== 'listarVentas') {
      expect(consultaPrincipal).toContain("v.estado = 'confirmada'");
    }
  });
});
