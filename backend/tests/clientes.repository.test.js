jest.mock('../src/config/db', () => ({
  pool: { query: jest.fn() },
}));

const { pool } = require('../src/config/db');
const {
  crearCliente,
  listarClientes,
} = require('../src/modules/clientes/clientes.repository');

describe('Repositorio de clientes — esquema físico', () => {
  beforeEach(() => jest.clearAllMocks());

  test('inserta los campos disponibles con parámetros alineados', async () => {
    pool.query.mockResolvedValueOnce([{ insertId: 12 }, []]);

    await crearCliente({
      tipo_documento: 'CC',
      documento: '123',
      nombre_contacto: 'Ana',
      apellido: 'Pérez',
      telefono: '3001234567',
      correo: 'ana@example.test',
      id_tipo_cliente: 2,
      estado_cliente: 1,
    });

    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining('primer_nombre, primer_apellido, telefono, correo'),
      ['CC', '123', 'Ana', 'Pérez', '3001234567', 'ana@example.test', 1, 2]
    );
  });

  test('no consulta una columna direccion que el schema no tiene', async () => {
    pool.query
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[{ total: 0 }], []]);

    await listarClientes({});

    expect(pool.query.mock.calls[0][0]).toContain('NULL AS direccion');
    expect(pool.query.mock.calls[0][0]).not.toContain('c.direccion');
  });
});
