/**
 * Pruebas unitarias con mocks — Spec 009: Pedidos
 * NO requieren conexión a MySQL. Se simulan los repositorios para probar
 * reglas de negocio, transacciones, validaciones y errores de cada servicio.
 */

// Mock del pool de BD para poder controlar connection.query dentro de transacciones.
const mockConnectionQuery = jest.fn();
const mockConnection = {
  beginTransaction: jest.fn().mockResolvedValue(undefined),
  commit: jest.fn().mockResolvedValue(undefined),
  rollback: jest.fn().mockResolvedValue(undefined),
  release: jest.fn(),
  query: mockConnectionQuery,
};
const mockPool = { getConnection: jest.fn().mockResolvedValue(mockConnection), query: jest.fn() };

jest.mock('../src/config/db', () => ({ pool: mockPool }));

jest.mock('../src/modules/pedidos/pedidos.repository', () => ({
  crearPedidoConDetalles: jest.fn(),
  obtenerPedidoPorId: jest.fn(),
  actualizarEstadoPedido: jest.fn(),
  anularPedido: jest.fn(),
  registrarEnvio: jest.fn(),
  obtenerStockDisponible: jest.fn(),
  reservarStock: jest.fn(),
  liberarStock: jest.fn(),
  actualizarStockReservado: jest.fn(),
  registrarMovimientoInventario: jest.fn(),
  obtenerInventarioIdPorProducto: jest.fn(),
}));

jest.mock('../src/modules/creditos-abonos/creditos.repository', () => ({
  obtenerCreditoActivoPorCliente: jest.fn(),
}));

jest.mock('../src/modules/creditos-abonos/abonos.repository', () => ({
  actualizarSaldoCredito: jest.fn(),
}));

const {
  crearPedidoConDetalles,
  obtenerPedidoPorId,
  actualizarEstadoPedido,
  anularPedido,
  registrarEnvio,
  obtenerStockDisponible,
  reservarStock,
  liberarStock,
  actualizarStockReservado,
  registrarMovimientoInventario,
  obtenerInventarioIdPorProducto,
} = require('../src/modules/pedidos/pedidos.repository');

const { obtenerCreditoActivoPorCliente } = require('../src/modules/creditos-abonos/creditos.repository');
const { actualizarSaldoCredito } = require('../src/modules/creditos-abonos/abonos.repository');

const {
  crearPedido,
  agregarProductosPedido,
  quitarProductoPedido,
  cambiarEstadoPedido,
  anularPedidoService,
  registrarEnvioPedido,
} = require('../src/modules/pedidos/pedidos.service');

const Usuario_id = 2;

function resetMocks() {
  jest.clearAllMocks();
  mockConnectionQuery.mockResolvedValue([]);
  reservarStock.mockResolvedValue(true);
  liberarStock.mockResolvedValue(true);
}

describe('Spec 009 — Pedidos (mocks, sin MySQL)', () => {
  beforeEach(resetMocks);

  describe('crearPedido (HU-67)', () => {
    const datosPedido = {
      Clientes_id: 2,
      Usuario_id: 2,
      metodo_pago: 'efectivo',
      subtotal: 50000,
      iva: 9500,
      total: 59500,
      detalles: [
        { Producto_id: 1, cantidad: 2, precio_unitario: 25000, precio_total: 50000 },
      ],
    };

    test('debe crear pedido, reservar stock y registrar movimiento (escenario de éxito)', async () => {
      obtenerStockDisponible.mockResolvedValue({ stock_disponible: 10 });
      obtenerInventarioIdPorProducto.mockResolvedValue(101);
      crearPedidoConDetalles.mockResolvedValue(1);
      obtenerPedidoPorId.mockResolvedValue({ id: 1, codigo: 'PED-000001', estado: 'pendiente', total: 59500, saldo: 59500 });

      const resultado = await crearPedido({ ...datosPedido });

      expect(crearPedidoConDetalles).toHaveBeenCalled();
      expect(obtenerStockDisponible).toHaveBeenCalledWith(1, expect.any(Object), true);
      expect(actualizarStockReservado).not.toHaveBeenCalled();
      expect(registrarMovimientoInventario).toHaveBeenCalledWith(
        101, 'separacion', 2, expect.any(String), Usuario_id, expect.any(Object)
      );
      expect(resultado.id).toBe(1);
      expect(resultado.estado).toBe('pendiente');
    });

    test('debe rechazar cuando no hay stock suficiente (409, RN-14)', async () => {
      obtenerStockDisponible.mockResolvedValue({ stock_disponible: 0 });

      await expect(crearPedido({ ...datosPedido })).rejects.toMatchObject({
        statusCode: 409,
        errorCode: 'STOCK_INSUFICIENTE',
      });
      expect(crearPedidoConDetalles).not.toHaveBeenCalled();
    });

    test('debe rechazar producto sin inventario (400)', async () => {
      obtenerStockDisponible.mockResolvedValue(null);

      await expect(crearPedido({ ...datosPedido })).rejects.toMatchObject({
        statusCode: 400,
        errorCode: 'PRODUCTO_SIN_INVENTARIO',
      });
    });

    test('debe combinar productos repetidos en una sola línea', async () => {
      obtenerStockDisponible.mockResolvedValue({ stock_disponible: 10 });
      crearPedidoConDetalles.mockResolvedValue(1);
      obtenerPedidoPorId.mockResolvedValue({ id: 1, estado: 'pendiente' });

      await crearPedido({
        ...datosPedido,
        detalles: [
          { Producto_id: 1, cantidad: 2, precio_unitario: 25000 },
          { Producto_id: 1, cantidad: 3, precio_unitario: 25000 },
        ]
      });

      expect(crearPedidoConDetalles).toHaveBeenCalledWith(
        expect.objectContaining({
          detalles: [expect.objectContaining({ Producto_id: 1, cantidad: 5, precio_total: 125000 })]
        }),
        expect.any(Object)
      );
    });

    test('debe validar cupo de crédito insuficiente (409, RF-PED-03)', async () => {
      obtenerStockDisponible.mockResolvedValue({ stock_disponible: 10 });
      obtenerCreditoActivoPorCliente.mockResolvedValue({
        id: 5, cupo_maximo: 1000000, saldo_pendiente: 800000, estado_credito: 'habilitado',
      });

      await expect(crearPedido({ ...datosPedido, metodo_pago: 'credito', total: 500000 }))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'CUPO_INSUFICIENTE' });

      expect(crearPedidoConDetalles).not.toHaveBeenCalled();
    });

    test('debe rechazar cliente sin crédito habilitado para pago a crédito (409)', async () => {
      obtenerStockDisponible.mockResolvedValue({ stock_disponible: 10 });
      obtenerCreditoActivoPorCliente.mockResolvedValue(null);

      await expect(crearPedido({ ...datosPedido, metodo_pago: 'credito' }))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'CREDITO_NO_HABILITADO' });
    });

    test('debe cargar el total al saldo del crédito al crear pedido a crédito (RN-17)', async () => {
      obtenerStockDisponible.mockResolvedValue({ stock_disponible: 10 });
      obtenerInventarioIdPorProducto.mockResolvedValue(101);
      mockConnectionQuery.mockResolvedValue([{ affectedRows: 1 }, []]);
      crearPedidoConDetalles.mockResolvedValue(1);
      obtenerPedidoPorId.mockResolvedValue({ id: 1, estado: 'pendiente' });
      obtenerCreditoActivoPorCliente.mockResolvedValue({
        id: 5, cupo_maximo: 5000000, saldo_pendiente: 0, estado_credito: 'habilitado',
      });

      await crearPedido({ ...datosPedido, metodo_pago: 'credito', total: 59500 });

      expect(actualizarSaldoCredito).toHaveBeenCalledWith(5, 59500, expect.any(Object));
    });
  });

  describe('cambiarEstadoPedido (HU-71)', () => {
    const pedidoConfirmado = {
      id: 1, estado: 'confirmado', metodo_pago: 'efectivo', saldo: 59500,
      detalles: [{ Producto_id: 1, cantidad: 2 }],
      codigo: 'PED-000001',
    };

    test('debe confirmar pedido y fijar vencimiento 24h', async () => {
      const pedidoPendiente = { id: 1, estado: 'pendiente', metodo_pago: 'efectivo', saldo: 59500, detalles: [], codigo: 'PED-1' };
      const pedidoConfirmado = { ...pedidoPendiente, estado: 'confirmado', fecha_confirmacion: new Date() };
      obtenerPedidoPorId.mockResolvedValueOnce(pedidoPendiente).mockResolvedValueOnce(pedidoConfirmado);
      actualizarEstadoPedido.mockResolvedValue(true);

      const resultado = await cambiarEstadoPedido(1, 'confirmado', Usuario_id);

      expect(actualizarEstadoPedido).toHaveBeenCalledWith(
        1, 'confirmado',
        expect.objectContaining({ fecha_confirmacion: expect.any(Date), fecha_vencimiento: expect.any(Date) }),
        expect.anything()
      );
      expect(resultado.estado).toBe('confirmado');
    });

    test('debe impedir entregar pedido con saldo pendiente sin crédito (409, RN-12)', async () => {
      // Estado preparando (transición válida preparando → entregado) con saldo pendiente
      const pedidoPreparando = { id: 1, estado: 'preparando', metodo_pago: 'efectivo', saldo: 59500, detalles: [], codigo: 'PED-1' };
      obtenerPedidoPorId.mockResolvedValue(pedidoPreparando);

      await expect(cambiarEstadoPedido(1, 'entregado', Usuario_id))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'SALDO_PENDIENTE' });
    });

    test('debe rechazar transición inválida (409)', async () => {
      obtenerPedidoPorId.mockResolvedValue({ ...pedidoConfirmado, estado: 'entregado' });

      await expect(cambiarEstadoPedido(1, 'preparando', Usuario_id))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'TRANSICION_NO_VALIDA' });
    });

    test('debe descontar stock físico y liberar reserva al entregar (sin tocar cantidad dos veces)', async () => {
      const pedidoAPagar = { id: 1, estado: 'preparando', metodo_pago: 'credito', saldo: 0, detalles: [{ Producto_id: 1, cantidad: 2 }], codigo: 'PED-1' };
      const pedidoEntregado = { ...pedidoAPagar, estado: 'entregado' };
      obtenerPedidoPorId.mockResolvedValueOnce(pedidoAPagar).mockResolvedValueOnce(pedidoEntregado);
      obtenerInventarioIdPorProducto.mockResolvedValue(101);
      mockConnectionQuery.mockResolvedValue([{ affectedRows: 1 }, []]);
      actualizarEstadoPedido.mockResolvedValue(true);

      await cambiarEstadoPedido(1, 'entregado', Usuario_id);

      expect(actualizarEstadoPedido).toHaveBeenCalled();
      expect(registrarMovimientoInventario).toHaveBeenCalledWith(
        101, 'salida', 2, expect.any(String), Usuario_id, expect.any(Object)
      );
      expect(liberarStock).toHaveBeenCalledWith(1, 2, expect.any(Object));
    });
  });

  describe('agregarProductosPedido (HU-69)', () => {
    test('debe rechazar agregar producto a pedido no editable (409, RN-16)', async () => {
      obtenerPedidoPorId.mockResolvedValue({ id: 1, estado: 'entregado', detalles: [], codigo: 'PED-1' });

      await expect(agregarProductosPedido(1, [{ Producto_id: 1, cantidad: 1 }], Usuario_id))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'ESTADO_NO_PERMITIDO' });
    });

    describe('quitarProductoPedido (HU-70)', () => {
      test('debe liberar la reserva al quitar un producto', async () => {
        const pedido = {
          id: 1, estado: 'pendiente', detalles: [{ Producto_id: 1, cantidad: 2, precio_unitario: 10 }],
          codigo: 'PED-1'
        };
        obtenerPedidoPorId.mockResolvedValueOnce(pedido).mockResolvedValueOnce(pedido);
        obtenerInventarioIdPorProducto.mockResolvedValue(101);
        mockConnectionQuery
          .mockResolvedValueOnce([[], []])
          .mockResolvedValueOnce([[{ precio_total: 0 }], []])
          .mockResolvedValueOnce([[], []]);

        await quitarProductoPedido(1, 1, Usuario_id);

        expect(liberarStock).toHaveBeenCalledWith(1, 2, expect.any(Object));
      });
    });

    test('debe rechazar stock insuficiente al agregar (409)', async () => {
      obtenerPedidoPorId.mockResolvedValue({ id: 1, estado: 'pendiente', detalles: [], codigo: 'PED-1' });
      obtenerStockDisponible.mockResolvedValue({ stock_disponible: 0 });

      await expect(agregarProductosPedido(1, [{ Producto_id: 1, cantidad: 1 }], Usuario_id))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'STOCK_INSUFICIENTE' });
    });
  });

  describe('anularPedidoService (HU-75)', () => {
    test('debe anular pedido no entregado y liberar stock_reservado', async () => {
      const pedido = { id: 1, estado: 'pendiente', detalles: [{ Producto_id: 1, cantidad: 2 }], codigo: 'PED-1' };
      obtenerPedidoPorId.mockResolvedValue(pedido);
      anularPedido.mockResolvedValue(true);
      obtenerInventarioIdPorProducto.mockResolvedValue(101);
      obtenerPedidoPorId.mockResolvedValueOnce(pedido).mockResolvedValueOnce({ ...pedido, estado: 'anulado' });

      const resultado = await anularPedidoService(1, 'Cliente desistió', Usuario_id);

      expect(anularPedido).toHaveBeenCalledWith(1, 'Cliente desistió', expect.any(Object));
      expect(resultado.estado).toBe('anulado');
    });

    test('debe impedir anular pedido entregado (409)', async () => {
      obtenerPedidoPorId.mockResolvedValue({ id: 1, estado: 'entregado', detalles: [], codigo: 'PED-1' });

      await expect(anularPedidoService(1, 'motivo', Usuario_id))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'ANULACION_NO_PERMITIDA' });
    });

    test('debe revertir el saldo del crédito al anular un pedido sin abonos', async () => {
      const pedido = {
        id: 1, Clientes_id: 4, estado: 'pendiente', metodo_pago: 'credito',
        total: 100.25, total_abonado: 0, detalles: [], codigo: 'PED-1'
      };
      obtenerPedidoPorId.mockResolvedValueOnce(pedido).mockResolvedValueOnce({ ...pedido, estado: 'anulado' });
      obtenerCreditoActivoPorCliente.mockResolvedValue({ id: 8, saldo_pendiente: 250.5 });
      anularPedido.mockResolvedValue(true);

      await anularPedidoService(1, 'motivo', Usuario_id);

      expect(actualizarSaldoCredito).toHaveBeenCalledWith(8, 150.25, expect.any(Object));
      expect(anularPedido).toHaveBeenCalled();
    });

    test('debe bloquear anulación mientras falte definir devolución de abonos', async () => {
      obtenerPedidoPorId.mockResolvedValue({
        id: 1, estado: 'pendiente', metodo_pago: 'efectivo', total_abonado: 20,
        detalles: [], codigo: 'PED-1'
      });

      await expect(anularPedidoService(1, 'motivo', Usuario_id))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'DEVOLUCION_ABONOS_PENDIENTE' });
      expect(anularPedido).not.toHaveBeenCalled();
      expect(mockConnection.rollback).toHaveBeenCalled();
    });
  });

  describe('registrarEnvioPedido (HU-78)', () => {
    test('debe impedir enviar pedido con saldo pendiente sin crédito (409)', async () => {
      obtenerPedidoPorId.mockResolvedValue({ id: 1, estado: 'confirmado', metodo_pago: 'efectivo', saldo: 50000, detalles: [], codigo: 'PED-1' });

      await expect(registrarEnvioPedido(1, 'Servientrega', 'GUIA-1', Usuario_id))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'SALDO_PENDIENTE' });
    });
  });
});
