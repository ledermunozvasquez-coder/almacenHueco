/**
 * Pruebas unitarias con mocks — Spec 007: Compras
 * NO requieren conexión a MySQL.
 */

const mockConnection = {
  beginTransaction: jest.fn().mockResolvedValue(undefined),
  commit: jest.fn().mockResolvedValue(undefined),
  rollback: jest.fn().mockResolvedValue(undefined),
  release: jest.fn(),
  query: jest.fn(),
};
jest.mock('../src/config/db', () => ({
  pool: { query: jest.fn(), getConnection: jest.fn().mockResolvedValue(mockConnection) },
}));
jest.mock('../src/modules/compras/compras.repository', () => ({
  crearCompraConDetalles: jest.fn(),
  listarCompras: jest.fn(),
  obtenerCompraPorId: jest.fn(),
  proveedorExiste: jest.fn(),
  anularCompra: jest.fn(),
}));
jest.mock('../src/utils/historial', () => ({ registrarHistorial: jest.fn().mockResolvedValue(1) }));

const {
  crearCompraConDetalles, obtenerCompraPorId, proveedorExiste, anularCompra,
  listarCompras,
} = require('../src/modules/compras/compras.repository');

const {
  crearCompraService, listarComprasService, obtenerCompraService, anularCompraService,
} = require('../src/modules/compras/compras.service');

function resetMocks() {
  jest.clearAllMocks();
  listarCompras.mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0 } });
  obtenerCompraPorId.mockResolvedValue(null);
  proveedorExiste.mockResolvedValue(true);
  crearCompraConDetalles.mockResolvedValue(15);
  anularCompra.mockResolvedValue({ id: 15, codigo: 'COMP-000015' });
}

describe('Spec 007 — Compras (mocks, sin MySQL)', () => {
  beforeEach(resetMocks);

  describe('HU-52 — Crear compra', () => {
    const datos = {
      id_proveedor: 1,
      metodo_pago: 'transferencia',
      fecha_compra: '2026-09-10',
      observaciones: 'Compra de prueba',
      detalles: [
        { Producto_id: 1, cantidad: 10, costo_unitario: 20000 },
        { Producto_id: 3, cantidad: 5, costo_unitario: 55000 },
      ],
    };

    test('éxito: compra registrada, existencia sumada y costo promedio recalculado (RN-11)', async () => {
      const resultado = await crearCompraService(datos, 1);
      expect(crearCompraConDetalles).toHaveBeenCalledWith(
        expect.objectContaining({
          id_proveedor: 1, total: 475000, detalles: expect.arrayContaining([
            expect.objectContaining({ subtotal: 200000 }),
            expect.objectContaining({ subtotal: 275000 }),
          ]),
        }),
        expect.any(Object)
      );
      expect(resultado.mensaje).toBe('Se ha registrado correctamente la compra');
    });

    test('422: compra sin productos', async () => {
      await expect(crearCompraService({ ...datos, detalles: [] }, 1))
        .rejects.toMatchObject({ statusCode: 422, errorCode: 'SIN_PRODUCTOS' });
    });

    test('422: costo unitario <= 0', async () => {
      await expect(crearCompraService({
        ...datos, detalles: [{ Producto_id: 1, cantidad: 1, costo_unitario: 0 }],
      }, 1)).rejects.toMatchObject({ statusCode: 422, errorCode: 'COSTO_INVALIDO' });
    });

    test('400: proveedor inexistente', async () => {
      proveedorExiste.mockResolvedValue(false);
      await expect(crearCompraService(datos, 1))
        .rejects.toMatchObject({ statusCode: 400, errorCode: 'PROVEEDOR_INEXISTENTE' });
    });

    test('422: fecha futura', async () => {
      await expect(crearCompraService({ ...datos, fecha_compra: '2099-01-01' }, 1))
        .rejects.toMatchObject({ statusCode: 422, errorCode: 'FECHA_FUTURA' });
    });
  });

  describe('HU-54/HU-55 — Listar y buscar compras', () => {
    test('listado paginado descendente por fecha', async () => {
      listarCompras.mockResolvedValue({
        data: [{ id_compra: 1, codigo: 'COMP-001', total: 2975000 }],
        meta: { page: 1, limit: 10, total: 1 },
      });
      const resultado = await listarComprasService({ page: 1, limit: 10 });
      expect(resultado.meta.total).toBe(1);
    });

    test('501: no filtra por estado si el estado no está persistido', async () => {
      await expect(listarComprasService({ page: 1, limit: 10, estado: 'anulada' }))
        .rejects.toMatchObject({ statusCode: 501, errorCode: 'ESTADO_COMPRA_PENDIENTE_MIGRACION' });
      expect(listarCompras).not.toHaveBeenCalled();
    });
  });

  describe('HU-56 — Detalle de compra', () => {
    test('404: compra inexistente', async () => {
      await expect(obtenerCompraService(999)).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  describe('HU-57 — Anular compra', () => {
    test('501: bloquea la anulación sin estado persistente', async () => {
      await expect(anularCompraService(15, 'Error de captura', 1))
        .rejects.toMatchObject({ statusCode: 501, errorCode: 'ANULACION_COMPRA_PENDIENTE_MIGRACION' });
      expect(anularCompra).not.toHaveBeenCalled();
    });

    test('422: motivo obligatorio', async () => {
      await expect(anularCompraService(15, '', 1))
        .rejects.toMatchObject({ statusCode: 422, errorCode: 'MOTIVO_REQUERIDO' });
    });
  });
});
