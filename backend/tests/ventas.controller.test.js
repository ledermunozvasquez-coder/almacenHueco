jest.mock('../src/modules/ventas/ventas.service', () => ({
  crearVentaService: jest.fn(),
  agregarProductosVentaService: jest.fn(),
  quitarProductosVentaService: jest.fn(),
  confirmarVentaService: jest.fn(),
  anularVentaService: jest.fn(),
  listarVentasService: jest.fn(),
  obtenerVentaPorIdService: jest.fn(),
  facturarPedidoService: jest.fn(),
  obtenerVentasIndicadoresService: jest.fn(),
  obtenerVentasPorCategoriaService: jest.fn()
}));

const { listarVentasService } = require('../src/modules/ventas/ventas.service');
const { listarVentasController } = require('../src/modules/ventas/ventas.controller');

function crearResponse() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn()
  };
}

describe('Autorización del controlador de Ventas', () => {
  beforeEach(() => jest.clearAllMocks());

  test('deniega a Cliente el listado general de ventas', async () => {
    const res = crearResponse();

    await listarVentasController(
      { usuario: { rol: 'Cliente' }, query: {} },
      res,
      jest.fn()
    );

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      ok: false,
      error: expect.objectContaining({ code: 'ACCESS_DENIED' })
    }));
    expect(listarVentasService).not.toHaveBeenCalled();
  });

  test('permite a Administrador consultar el listado', async () => {
    const res = crearResponse();
    listarVentasService.mockResolvedValue({ data: [], meta: { total: 0 } });

    await listarVentasController(
      { usuario: { rol: 'Administrador' }, query: {} },
      res,
      jest.fn()
    );

    expect(listarVentasService).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
  });
});
