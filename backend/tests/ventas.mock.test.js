/**
 * Pruebas unitarias con mocks — Spec 011: Ventas
 * NO requieren conexión a MySQL. Se simulan el pool de BD y los repositorios
 * para probar HU-103 (facturación real), confirmación/anulación con inventario,
 * validaciones y reglas de negocio (transacciones y rollback).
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

jest.mock('../src/modules/ventas/ventas.repository', () => ({
  crearVenta: jest.fn(),
  agregarProductoVenta: jest.fn(),
  quitarProductoVenta: jest.fn(),
  obtenerVentaPorId: jest.fn(),
  obtenerVentaPorPedido: jest.fn(),
  listarVentas: jest.fn(),
  confirmarVenta: jest.fn(),
  anularVenta: jest.fn(),
  obtenerVentasParaIndicadores: jest.fn(),
  obtenerVentasPorCategoria: jest.fn(),
  obtenerInventarioIdPorProducto: jest.fn(),
  obtenerStockDisponible: jest.fn(),
  descontarStockVenta: jest.fn(),
  devolverStockVenta: jest.fn(),
  liberarReservaPedido: jest.fn(),
  restaurarReservaPedido: jest.fn(),
}));

jest.mock('../src/modules/pedidos/pedidos.repository', () => ({
  obtenerPedidoPorId: jest.fn(),
}));

const {
  crearVenta, agregarProductoVenta, quitarProductoVenta, obtenerVentaPorId,
  obtenerVentaPorPedido, confirmarVenta, anularVenta, obtenerInventarioIdPorProducto,
  obtenerStockDisponible, descontarStockVenta, devolverStockVenta,
  liberarReservaPedido, restaurarReservaPedido,
} = require('../src/modules/ventas/ventas.repository');

const { obtenerPedidoPorId: obtenerPedidoParaFacturacion } = require('../src/modules/pedidos/pedidos.repository');

const {
  crearVentaService, confirmarVentaService, anularVentaService, facturarPedidoService,
} = require('../src/modules/ventas/ventas.service');

const Usuario_id = 2;

function resetMocks() {
  jest.clearAllMocks();
  mockConnectionQuery.mockResolvedValue([[{ precio_compra: 20000 }], []]);
  agregarProductoVenta.mockResolvedValue(1);
  obtenerVentaPorPedido.mockResolvedValue(null);
  obtenerStockDisponible.mockResolvedValue({ id: 101, stock_disponible: 10 });
  descontarStockVenta.mockResolvedValue(true);
  liberarReservaPedido.mockResolvedValue(true);
  restaurarReservaPedido.mockResolvedValue(true);
}

describe('Spec 011 — Ventas (mocks, sin MySQL)', () => {
  beforeEach(resetMocks);

  describe('crearVentaService (HU-95)', () => {
    test('debe crear venta con cliente y productos', async () => {
      crearVenta.mockResolvedValue(100);
      obtenerVentaPorId.mockResolvedValue({ id: 100, codigo: 'VEN-000100', estado: 'en_proceso', detalles: [] });

      const resultado = await crearVentaService({
        Clientes_id: 2, metodo_pago: 'efectivo', subtotal: 50000, iva: 9500, total: 59500,
        productos: [{ Producto_id: 1, cantidad: 2, precio_unitario: 25000 }],
      }, Usuario_id);

      expect(crearVenta).toHaveBeenCalledWith(
        expect.objectContaining({ Clientes_id: 2, id_vendedor: Usuario_id, metodo_pago: 'efectivo', total: 59500 }),
        expect.any(Object)
      );
      expect(resultado.estado).toBe('en_proceso');
    });

    test('debe rechazar venta sin cliente (422, RF-VEN-03)', async () => {
      await expect(crearVentaService({
        metodo_pago: 'efectivo', total: 50000, productos: [{ Producto_id: 1, cantidad: 1 }],
      }, Usuario_id)).rejects.toMatchObject({ statusCode: 422, errorCode: 'CLIENTE_REQUERIDO' });
    });

    test('debe rechazar venta sin productos (422, RF-VEN-03)', async () => {
      await expect(crearVentaService({
        Clientes_id: 2, metodo_pago: 'efectivo', total: 50000, productos: [],
      }, Usuario_id)).rejects.toMatchObject({ statusCode: 422, errorCode: 'PRODUCTOS_REQUERIDOS' });
    });
  });

  describe('confirmarVentaService (HU-95, RN-23)', () => {
    const ventaEnProceso = {
      id: 100, estado: 'en_proceso', codigo: 'VEN-000100', detalles: [
        { Producto_id: 1, cantidad: 2 },
        { Producto_id: 3, cantidad: 1 },
      ],
    };

    test('debe confirmar venta y descontar existencias una sola vez', async () => {
      obtenerVentaPorId.mockResolvedValue(ventaEnProceso);
      obtenerInventarioIdPorProducto.mockResolvedValue(101);
      obtenerStockDisponible.mockResolvedValue({ id: 101, stock_disponible: 10 });
      confirmarVenta.mockResolvedValue(true);
      obtenerVentaPorId.mockResolvedValueOnce(ventaEnProceso).mockResolvedValueOnce({ ...ventaEnProceso, estado: 'confirmada' });

      const resultado = await confirmarVentaService(100, Usuario_id);

      expect(descontarStockVenta).toHaveBeenCalledTimes(2);
      expect(confirmarVenta).toHaveBeenCalledWith(100, Usuario_id, expect.any(Object));
      expect(mockPool.getConnection).toHaveBeenCalled(); // transacción
      expect(resultado.estado).toBe('confirmada');
    });

    test('debe rechazar stock insuficiente al confirmar (409, RNF-SAF-01)', async () => {
      obtenerVentaPorId.mockResolvedValue(ventaEnProceso);
      obtenerInventarioIdPorProducto.mockResolvedValue(101);
      obtenerStockDisponible.mockResolvedValue({ id: 101, stock_disponible: 0 });

      await expect(confirmarVentaService(100, Usuario_id))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'STOCK_INSUFICIENTE' });

      expect(confirmarVenta).not.toHaveBeenCalled();
      expect(mockConnection.rollback).toHaveBeenCalled(); // rollback de la transacción
    });

    test('debe impedir confirmar venta ya procesada (409)', async () => {
      obtenerVentaPorId.mockResolvedValue({ ...ventaEnProceso, estado: 'confirmada' });

      await expect(confirmarVentaService(100, Usuario_id))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'ESTADO_NO_PERMITIDO' });
    });
  });

  describe('anularVentaService (HU-101, RN-23)', () => {
    test('debe anular venta confirmada y devolver existencias', async () => {
      const ventaConfirmada = {
        id: 100, estado: 'confirmada', codigo: 'VEN-000100', detalles: [{ Producto_id: 1, cantidad: 2 }],
      };
      obtenerVentaPorId.mockResolvedValue(ventaConfirmada);
      obtenerInventarioIdPorProducto.mockResolvedValue(101);
      anularVenta.mockResolvedValue(true);
      obtenerVentaPorId.mockResolvedValueOnce(ventaConfirmada).mockResolvedValueOnce({ ...ventaConfirmada, estado: 'anulada' });

      const resultado = await anularVentaService(100, 'Error', Usuario_id);

      expect(devolverStockVenta).toHaveBeenCalledTimes(1);
      expect(anularVenta).toHaveBeenCalledWith(100, 'Error', Usuario_id, expect.any(Object));
      expect(resultado.estado).toBe('anulada');
    });

    test('debe impedir anular venta ya anulada (409)', async () => {
      obtenerVentaPorId.mockResolvedValue({ id: 100, estado: 'anulada' });

      await expect(anularVentaService(100, 'motivo', Usuario_id))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'VENTA_YA_ANULADA' });
    });
  });

  describe('facturarPedidoService (HU-103)', () => {
    const pedidoPagado = {
      id: 1, codigo: 'PED-000001', Clientes_id: 2, metodo_pago: 'efectivo',
      subtotal: 50000, iva: 9500, total: 59500, saldo: 0, estado: 'confirmado',
      detalles: [{ Producto_id: 1, cantidad: 2, precio_unitario: 25000, precio_total: 50000 }],
    };

    test('debe convertir un pedido pagado en venta confirmada (operación real, transacción)', async () => {
      obtenerPedidoParaFacturacion.mockResolvedValue(pedidoPagado);
      crearVenta.mockResolvedValue(200);
      obtenerInventarioIdPorProducto.mockResolvedValue(101);
      mockConnectionQuery.mockResolvedValue([[{ precio_compra: 20000 }], []]);
      descontarStockVenta.mockResolvedValue(true);
      obtenerVentaPorId.mockResolvedValue({ id: 200, codigo: 'VEN-000200', id_pedido: 1, estado: 'confirmada' });

      const resultado = await facturarPedidoService(1, Usuario_id);

      expect(crearVenta).toHaveBeenCalledWith(
        expect.objectContaining({ Clientes_id: 2, id_vendedor: Usuario_id, id_pedido: 1, estado: 'confirmada', total: 59500 }),
        expect.any(Object)
      );
      expect(mockPool.getConnection).toHaveBeenCalled();
      expect(descontarStockVenta).toHaveBeenCalledWith(
        101, 2, expect.any(String), Usuario_id, expect.any(Object), true
      );
      expect(mockConnection.commit).toHaveBeenCalled();
      expect(resultado.estado).toBe('confirmada');
    });

    test('debe impedir facturar pedido con saldo pendiente que no es a crédito (409, RF-VEN-13)', async () => {
      const pedidoSaldoPendiente = { ...pedidoPagado, metodo_pago: 'efectivo', saldo: 20000 };
      obtenerPedidoParaFacturacion.mockResolvedValue(pedidoSaldoPendiente);

      await expect(facturarPedidoService(1, Usuario_id))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'SALDO_PENDIENTE' });

      expect(crearVenta).not.toHaveBeenCalled();
    });

    test('debe permitir facturar pedido a crédito aunque tenga saldo (RF-VEN-12)', async () => {
      const pedidoCredito = { ...pedidoPagado, metodo_pago: 'credito', saldo: 59500 };
      obtenerPedidoParaFacturacion.mockResolvedValue(pedidoCredito);
      crearVenta.mockResolvedValue(201);
      mockConnectionQuery.mockResolvedValue([[{ precio_compra: 20000 }]]);
      obtenerVentaPorId.mockResolvedValue({ id: 201, id_pedido: 1, estado: 'confirmada' });

      const resultado = await facturarPedidoService(1, Usuario_id);

      expect(crearVenta).toHaveBeenCalled();
      expect(resultado.estado).toBe('confirmada');
    });

    test('debe impedir facturar pedido anulado (409)', async () => {
      obtenerPedidoParaFacturacion.mockResolvedValue({ ...pedidoPagado, estado: 'anulado' });

      await expect(facturarPedidoService(1, Usuario_id))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'PEDIDO_ANULADO' });
    });

    test('debe impedir facturar un pedido que ya tiene venta asociada', async () => {
      obtenerPedidoParaFacturacion.mockResolvedValue(pedidoPagado);
      obtenerVentaPorPedido.mockResolvedValue({ id: 200, estado: 'confirmada' });

      await expect(facturarPedidoService(1, Usuario_id))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'PEDIDO_YA_FACTURADO' });

      expect(crearVenta).not.toHaveBeenCalled();
      expect(mockConnection.rollback).toHaveBeenCalled();
    });

    test('debe rechazar pedido no encontrado (404)', async () => {
      obtenerPedidoParaFacturacion.mockResolvedValue(null);

      await expect(facturarPedidoService(999, Usuario_id))
        .rejects.toMatchObject({ statusCode: 404, errorCode: 'PEDIDO_NO_ENCONTRADO' });
    });

    test('no debe descontar stock dos veces cuando el pedido ya fue entregado', async () => {
      const pedidoEntregado = { ...pedidoPagado, estado: 'entregado' };
      obtenerPedidoParaFacturacion.mockResolvedValue(pedidoEntregado);
      crearVenta.mockResolvedValue(202);
      obtenerVentaPorId.mockResolvedValue({ id: 202, id_pedido: 1, estado: 'confirmada' });

      await facturarPedidoService(1, Usuario_id);

      expect(descontarStockVenta).not.toHaveBeenCalled();
    });
  });
});
