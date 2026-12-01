jest.mock('../src/config/db', () => ({
  pool: { query: jest.fn() },
}));

const { pool } = require('../src/config/db');
const {
  crearProveedor,
  listarProveedores,
} = require('../src/modules/proveedores/proveedores.repository');

describe('Repositorio de proveedores — esquema físico', () => {
  beforeEach(() => jest.clearAllMocks());

  test('persiste NIT en nit_proveedor y alinea los parámetros', async () => {
    pool.query.mockResolvedValueOnce([{ insertId: 6 }, []]);

    await crearProveedor({
      tipo_documento: 'CC',
      documento: '123',
      nombre_contacto: 'Carlos',
      apellido_contacto: 'López',
      nit: '900123456',
      telefono: '6041234567',
      correo: 'ventas@example.test',
    });

    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining('segundo_apellido, nit_proveedor, telefono'),
      ['CC', '123', 'Carlos', 'López', '900123456', '6041234567', 'ventas@example.test']
    );
  });

  test('busca usando exclusivamente columnas existentes y estados no compatibles responden 501', async () => {
    pool.query
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[{ total: 0 }], []]);

    await listarProveedores({ q: 'textil' });

    const sql = pool.query.mock.calls[0][0];
    expect(sql).toContain('nit_proveedor');
    expect(sql).toContain('correo_electronico');
    expect(sql).not.toContain('razon_social LIKE');
    await expect(listarProveedores({ estado: 'activo' }))
      .rejects.toMatchObject({ statusCode: 501, errorCode: 'ESTADO_PROVEEDOR_PENDIENTE_MIGRACION' });
  });
});
