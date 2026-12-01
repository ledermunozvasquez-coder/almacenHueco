jest.mock('../src/modules/pedidos/pedidos.service', () => ({
  crearPedido: jest.fn(),
  agregarProductosPedido: jest.fn(),
  quitarProductoPedido: jest.fn(),
  cambiarEstadoPedido: jest.fn(),
  anularPedidoService: jest.fn(),
  registrarEnvioPedido: jest.fn(),
  listarPedidosService: jest.fn(),
  obtenerPedidosDeClienteService: jest.fn(),
  obtenerPedidoPorIdService: jest.fn(),
  obtenerPedidosVencidosService: jest.fn(),
  anularPedidoVencido: jest.fn(),
  obtenerPedidosPorVencerService: jest.fn(),
  buscarPedidosService: jest.fn()
}));

process.env.JWT_SECRET = process.env.JWT_SECRET || 'pedidos-route-test-secret';

const express = require('express');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const { listarPedidosService, obtenerPedidosDeClienteService } = require('../src/modules/pedidos/pedidos.service');
const { obtenerPedidosPorVencerService } = require('../src/modules/pedidos/pedidos.service');
const {
  listarPedidosController,
  obtenerMisPedidosController
} = require('../src/modules/pedidos/pedidos.controller');
const pedidosRouter = require('../src/modules/pedidos/pedidos.routes');
const { errorHandler } = require('../src/middlewares/errorHandler');

const app = express();
app.use(pedidosRouter);
app.use(errorHandler);

function crearResponse() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn()
  };
}

describe('Autorización del controlador de Pedidos', () => {
  beforeEach(() => jest.clearAllMocks());

  test('deniega a Cliente el listado general de pedidos', async () => {
    const res = crearResponse();

    await listarPedidosController(
      { usuario: { rol: 'Cliente' }, query: {} },
      res,
      jest.fn()
    );

    expect(res.status).toHaveBeenCalledWith(403);
    expect(listarPedidosService).not.toHaveBeenCalled();
  });

  test('no asocia el usuario Cliente con Clientes.id sin contrato del módulo 008', async () => {
    const res = crearResponse();

    await obtenerMisPedidosController(
      { usuario: { rol: 'Cliente', id: 7 }, query: {} },
      res,
      jest.fn()
    );

    expect(res.status).toHaveBeenCalledWith(501);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      ok: false,
      error: expect.objectContaining({ code: 'CLIENTE_NO_VINCULADO' })
    }));
    expect(obtenerPedidosDeClienteService).not.toHaveBeenCalled();
  });

  test('GET /pedidos/por-vencer no se interpreta como GET /pedidos/:id', async () => {
    obtenerPedidosPorVencerService.mockResolvedValue([{ id: 8 }]);
    const token = jwt.sign(
      { id: 1, rol: 'Administrador', permisos: [] },
      process.env.JWT_SECRET
    );

    const res = await request(app)
      .get('/pedidos/por-vencer?horas=2')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([{ id: 8 }]);
    expect(obtenerPedidosPorVencerService).toHaveBeenCalledWith(2);
  });
});
