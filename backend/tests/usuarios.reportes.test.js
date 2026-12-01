jest.mock('../src/modules/usuarios/usuarios.repository', () => ({
  listarUsuariosParaReporte: jest.fn(),
}));

const { listarUsuariosParaReporte } = require('../src/modules/usuarios/usuarios.repository');
const { generarReporteUsuarios } = require('../src/modules/usuarios/usuarios.reportes.service');

describe('HU-21 — Reportes de usuarios', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    listarUsuariosParaReporte.mockResolvedValue([
      {
        id_usuario: 1,
        nombre: 'Ana',
        apellido: 'Pérez',
        correo: 'ana@example.test',
        rol: 'Administrador',
        estado: 1,
        created_at: '2026-01-01',
      },
      {
        id_usuario: 2,
        nombre: 'Luis',
        apellido: 'Gómez',
        correo: 'luis@example.test',
        rol: 'Vendedor',
        estado: 0,
        created_at: '2026-01-02',
      },
    ]);
  });

  test('genera PDF con filtros y totales', async () => {
    const reporte = await generarReporteUsuarios({ rol: '2', estado: '1', formato: 'pdf' });
    expect(listarUsuariosParaReporte).toHaveBeenCalledWith({ rol: '2', estado: '1' });
    expect(reporte.buffer.subarray(0, 4).toString()).toBe('%PDF');
    expect(reporte.totales).toEqual({ total: 2, activos: 1, inactivos: 1 });
  });

  test('genera Excel y rechaza formatos no especificados', async () => {
    const reporte = await generarReporteUsuarios({ formato: 'excel' });
    expect(reporte.buffer.subarray(0, 2).toString()).toBe('PK');
    await expect(generarReporteUsuarios({ formato: 'csv' }))
      .rejects.toMatchObject({ statusCode: 422, errorCode: 'FORMATO_INVALIDO' });
  });
});
