jest.mock('../src/config/db', () => ({
  pool: { query: jest.fn() },
}));

const { pool } = require('../src/config/db');
const { listarUsuariosParaReporte } = require('../src/modules/usuarios/usuarios.repository');

describe('Repositorio de usuarios — HU-21', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('consulta todos los usuarios aplicando filtros por rol y estado', async () => {
    pool.query.mockResolvedValueOnce([[{ id_usuario: 1, estado: 1 }], []]);

    const usuarios = await listarUsuariosParaReporte({ rol: '2', estado: '1' });

    expect(usuarios).toEqual([{ id_usuario: 1, estado: 1 }]);
    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining('u.ROL_id = ? AND u.estado = ?'),
      ['2', 1]
    );
  });
});
