/**
 * Pruebas unitarias con mocks — Spec 006: Proveedores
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
jest.mock('../src/modules/proveedores/proveedores.repository', () => ({
  listarProveedores: jest.fn(),
  obtenerProveedorPorId: jest.fn(),
  existeProveedorConNit: jest.fn(),
  existeProveedorConDocumento: jest.fn(),
  contarComprasDeProveedor: jest.fn(),
  crearProveedor: jest.fn(),
  editarProveedor: jest.fn(),
  cambiarEstadoProveedor: jest.fn(),
  eliminarProveedor: jest.fn(),
}));
jest.mock('../src/utils/historial', () => ({ registrarHistorial: jest.fn().mockResolvedValue(1) }));

const {
  obtenerProveedorPorId, existeProveedorConNit, existeProveedorConDocumento,
  contarComprasDeProveedor, crearProveedor, editarProveedor,
  cambiarEstadoProveedor, eliminarProveedor, listarProveedores,
} = require('../src/modules/proveedores/proveedores.repository');

const {
  crearProveedorService, listarProveedoresService, obtenerProveedorService,
  editarProveedorService, cambiarEstadoProveedorService, eliminarProveedorService,
} = require('../src/modules/proveedores/proveedores.service');

function resetMocks() {
  jest.clearAllMocks();
  listarProveedores.mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0 } });
  obtenerProveedorPorId.mockResolvedValue(null);
  existeProveedorConNit.mockResolvedValue(false);
  existeProveedorConDocumento.mockResolvedValue(false);
  contarComprasDeProveedor.mockResolvedValue(0);
  crearProveedor.mockResolvedValue(8);
  editarProveedor.mockResolvedValue(true);
  cambiarEstadoProveedor.mockResolvedValue(true);
  eliminarProveedor.mockResolvedValue(true);
}

describe('Spec 006 — Proveedores (mocks, sin MySQL)', () => {
  beforeEach(resetMocks);

  describe('HU-45 — Crear proveedor', () => {
    const datos = {
      nit: '812345678', razon_social: 'Textiles del Sur',
      nombre_contacto: 'Carlos', apellido_contacto: 'Mendez',
      tipo_documento: 'NIT', documento: '812345678',
      telefono: '6041234567', correo: 'ventas@textilesdelsur.com',
      ciudad: 'Medellín', direccion: 'Cra 10',
    };

    test('501: alta bloqueada hasta poder persistir la ficha completa', async () => {
      await expect(crearProveedorService(datos, 1))
        .rejects.toMatchObject({ statusCode: 501, errorCode: 'PROVEEDOR_PENDIENTE_MIGRACION' });
      expect(crearProveedor).not.toHaveBeenCalled();
    });

    test('409: NIT duplicado (RF-PRO-01/RN-09)', async () => {
      existeProveedorConNit.mockResolvedValue(true);
      await expect(crearProveedorService(datos, 1))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'NIT_DUPLICADO' });
    });

    test('422: campos obligatorios vacíos', async () => {
      await expect(crearProveedorService({ ...datos, nit: '' }, 1))
        .rejects.toMatchObject({ statusCode: 422, errorCode: 'NIT_REQUERIDO' });
    });
  });

  describe('HU-46/HU-47 — Listar y buscar', () => {
    test('listado paginado', async () => {
      listarProveedores.mockResolvedValue({
        data: [{ id_proveedor: 1, nit: '812345678', razon_social: 'Textiles del Sur' }],
        meta: { page: 1, limit: 10, total: 1 },
      });
      const resultado = await listarProveedoresService({ page: 1, limit: 10, q: 'textil' });
      expect(resultado.meta.total).toBe(1);
    });
  });

  describe('HU-49 — Editar proveedor', () => {
    test('501: no edita un proveedor cuya actividad no se puede verificar', async () => {
      obtenerProveedorPorId.mockResolvedValue({ id_proveedor: 1, nit: '812345678', estado: null });
      contarComprasDeProveedor.mockResolvedValue(0);
      await expect(editarProveedorService(1, { telefono: '6049999999' }, 1))
        .rejects.toMatchObject({ statusCode: 501, errorCode: 'ESTADO_PROVEEDOR_PENDIENTE_MIGRACION' });
      expect(editarProveedor).not.toHaveBeenCalled();
    });

    test('409: no cambiar NIT si tiene compras (RN-09)', async () => {
      obtenerProveedorPorId.mockResolvedValue({ id_proveedor: 1, nit: '812345678', estado: 1 });
      contarComprasDeProveedor.mockResolvedValue(2);
      await expect(editarProveedorService(1, { nit: '111111111' }, 1))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'NIT_CON_COMPRAS' });
    });
  });

  describe('HU-50/HU-51 — Estado y eliminación', () => {
    test('501: estado no disponible hasta que exista la columna física', async () => {
      obtenerProveedorPorId.mockResolvedValue({ id_proveedor: 1 });
      await expect(cambiarEstadoProveedorService(1, 'inactivo', 1))
        .rejects.toMatchObject({
          statusCode: 501,
          errorCode: 'ESTADO_PROVEEDOR_PENDIENTE_MIGRACION',
        });
    });

    test('409: no eliminar proveedor con compras (RN-10)', async () => {
      obtenerProveedorPorId.mockResolvedValue({ id_proveedor: 1, nit: '812345678' });
      contarComprasDeProveedor.mockResolvedValue(1);
      await expect(eliminarProveedorService(1, 1))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'PROVEEDOR_CON_COMPRAS' });
    });

    test('éxito: eliminar sin compras', async () => {
      obtenerProveedorPorId.mockResolvedValue({ id_proveedor: 1, nit: '812345678' });
      contarComprasDeProveedor.mockResolvedValue(0);
      const resultado = await eliminarProveedorService(1, 1);
      expect(resultado.mensaje).toBe('Se ha eliminado correctamente el proveedor');
    });
  });
});
