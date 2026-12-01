jest.mock('../src/modules/compras/compras.repository', () => ({
  obtenerCompraPorId: jest.fn(),
}));

const { obtenerCompraPorId } = require('../src/modules/compras/compras.repository');
const { generarPdfCompra } = require('../src/modules/compras/compras.reportes.service');

describe('HU-58 — PDF de compra', () => {
  beforeEach(() => jest.clearAllMocks());

  test('genera PDF con el detalle de la compra', async () => {
    obtenerCompraPorId.mockResolvedValue({
      codigo: 'COMP-0001',
      fecha_registro: '2026-01-20',
      proveedor_nombre: 'Proveedor de prueba',
      nit: '900123456',
      total: 50000,
      detalles: [{
        Producto_id: 1,
        producto_nombre: 'Camisa',
        cantidad: 2,
        costo_unitario: 25000,
        subtotal: 50000,
      }],
    });

    const pdf = await generarPdfCompra(1);
    expect(pdf.buffer.subarray(0, 4).toString()).toBe('%PDF');
    expect(pdf.filename).toBe('compra-1.pdf');
  });

  test('retorna 404 para compras inexistentes', async () => {
    obtenerCompraPorId.mockResolvedValue(null);
    await expect(generarPdfCompra(999))
      .rejects.toMatchObject({ statusCode: 404, errorCode: 'COMPRA_NO_ENCONTRADA' });
  });
});
