/**
 * Pruebas unitarias con mocks — Spec 001: Roles y permisos
 * NO requieren conexión a MySQL. Se simulan los repositorios.
 */

const mockConnection = {
  beginTransaction: jest.fn().mockResolvedValue(undefined),
  commit: jest.fn().mockResolvedValue(undefined),
  rollback: jest.fn().mockResolvedValue(undefined),
  release: jest.fn(),
  query: jest.fn(),
};
jest.mock('../src/config/db', () => ({
  pool: {
    query: jest.fn(),
    getConnection: jest.fn().mockResolvedValue(mockConnection),
  },
}));
jest.mock('../src/modules/roles-permisos/roles.repository', () => ({
  listarRoles: jest.fn(),
  obtenerRolPorId: jest.fn(),
  existeRolConNombre: jest.fn(),
  contarUsuariosDeRol: jest.fn(),
  crearRol: jest.fn(),
  editarRol: jest.fn(),
  cambiarEstadoRol: jest.fn(),
  eliminarRol: jest.fn(),
  asociarPermisosARol: jest.fn(),
  obtenerIdsPermisosDeRol: jest.fn(),
  retirarPermisoDeRol: jest.fn(),
  contarPermisosDeRol: jest.fn(),
  listarPermisos: jest.fn(),
  obtenerPermisoPorId: jest.fn(),
  existePermisoConNombre: jest.fn(),
}));
jest.mock('../src/utils/historial', () => ({ registrarHistorial: jest.fn().mockResolvedValue(1) }));

const {
  crearRol,
  obtenerRolPorId,
  existeRolConNombre,
  contarUsuariosDeRol,
  editarRol,
  cambiarEstadoRol,
  eliminarRol,
  asociarPermisosARol,
  obtenerIdsPermisosDeRol,
  retirarPermisoDeRol,
  contarPermisosDeRol,
  listarRoles,
  listarPermisos,
  obtenerPermisoPorId,
  existePermisoConNombre,
} = require('../src/modules/roles-permisos/roles.repository');

const {
  crearRolService,
  editarRolService,
  listarRolesService,
  obtenerRolService,
  cambiarEstadoRolService,
  eliminarRolService,
  asignarPermisosService,
  retirarPermisoService,
  listarPermisosDeRolService,
} = require('../src/modules/roles-permisos/roles.service');

function resetMocks() {
  jest.clearAllMocks();
  listarRoles.mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0 } });
  obtenerRolPorId.mockResolvedValue(null);
  existeRolConNombre.mockResolvedValue(false);
  contarUsuariosDeRol.mockResolvedValue(0);
  crearRol.mockResolvedValue(1);
  editarRol.mockResolvedValue(true);
  cambiarEstadoRol.mockResolvedValue(true);
  eliminarRol.mockResolvedValue(true);
  asociarPermisosARol.mockResolvedValue(undefined);
  obtenerIdsPermisosDeRol.mockResolvedValue([]);
  retirarPermisoDeRol.mockResolvedValue(true);
  contarPermisosDeRol.mockResolvedValue(2);
  listarPermisos.mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0 } });
  obtenerPermisoPorId.mockResolvedValue({ id_permiso: 1, nombre: 'gestionar_roles' });
  existePermisoConNombre.mockResolvedValue(false);
}

describe('Spec 001 — Roles y permisos (mocks, sin MySQL)', () => {
  beforeEach(resetMocks);

  describe('HU-01 — Crear un rol', () => {
    test('éxito: crea rol activo con permisos asociados', async () => {
      const resultado = await crearRolService({
        nombre_rol: 'Bodeguero',
        descripcion: 'Encargado de la bodega',
        permisos: [1, 2],
        id_usuario: 1,
      });
      expect(crearRol).toHaveBeenCalled();
      expect(asociarPermisosARol).toHaveBeenCalledWith(1, [1, 2], expect.any(Object));
      expect(resultado.estado).toBe('activo');
      expect(resultado.mensaje).toBe('Rol creado correctamente');
    });

    test('409: nombre de rol duplicado (RF-ROL-02)', async () => {
      existeRolConNombre.mockResolvedValue(true);
      await expect(crearRolService({
        nombre_rol: 'Administrador',
        descripcion: 'Rol administrador',
        permisos: [1],
      })).rejects.toMatchObject({ statusCode: 409, errorCode: 'ROL_DUPLICADO' });
    });

    test('422: nombre demasiado corto', async () => {
      await expect(crearRolService({
        nombre_rol: 'AB',
        descripcion: 'x',
        permisos: [1],
      })).rejects.toMatchObject({ statusCode: 422 });
    });

    test('422: sin permisos asociados', async () => {
      await expect(crearRolService({
        nombre_rol: 'Valido',
        descripcion: 'Descripción válida',
        permisos: [],
      })).rejects.toMatchObject({ statusCode: 422, errorCode: 'PERMISOS_REQUERIDOS' });
    });
  });

  describe('HU-02 — Editar un rol', () => {
    test('éxito: edita nombre y descripción', async () => {
      obtenerRolPorId.mockResolvedValue({ id_rol: 5, nombre_rol: 'Viejo', descripcion: 'antigua' });
      const resultado = await editarRolService(5, { nombre_rol: 'Nuevo', descripcion: 'nueva desc' }, 1);
      expect(editarRol).toHaveBeenCalled();
      expect(resultado.mensaje).toBe('Se ha editado el rol correctamente');
    });

    test('409: cambiar nombre de rol con usuarios asociados (RF-ROL-04)', async () => {
      obtenerRolPorId.mockResolvedValue({ id_rol: 5, nombre_rol: 'Viejo', descripcion: 'a' });
      contarUsuariosDeRol.mockResolvedValue(3);
      await expect(editarRolService(5, { nombre_rol: 'Otro', descripcion: 'a' }, 1))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'ROL_CON_DEPENDENCIAS' });
    });

    test('404: rol inexistente', async () => {
      obtenerRolPorId.mockResolvedValue(null);
      await expect(editarRolService(999, { nombre_rol: 'X' }, 1))
        .rejects.toMatchObject({ statusCode: 404 });
    });
  });

  describe('HU-03/HU-04 — Listar y buscar roles', () => {
    test('lista paginada con búsqueda', async () => {
      listarRoles.mockResolvedValue({
        data: [{ id_rol: 1, nombre_rol: 'Vendedor' }],
        meta: { page: 1, limit: 10, total: 1 },
      });
      const resultado = await listarRolesService({ page: 1, limit: 10, q: 'vend' });
      expect(listarRoles).toHaveBeenCalledWith({ page: 1, limit: 10, q: 'vend' });
      expect(resultado.meta.total).toBe(1);
    });
  });

  describe('HU-05 — Detalle de rol', () => {
    test('devuelve rol con permisos', async () => {
      obtenerRolPorId.mockResolvedValue({
        id_rol: 2, nombre_rol: 'Vendedor', estado: 'activo',
        permisos: [{ id_permiso: 3, nombre: 'gestionar_productos' }],
      });
      const rol = await obtenerRolService(2);
      expect(rol.permisos.length).toBe(1);
    });

    test('404: rol no encontrado', async () => {
      await expect(obtenerRolService(999)).resolves.toBeNull();
    });
  });

  describe('HU-06 — Cambiar estado de rol', () => {
    test('éxito: inactiva rol sin usuarios', async () => {
      obtenerRolPorId.mockResolvedValue({ id_rol: 3, nombre_rol: 'X' });
      contarUsuariosDeRol.mockResolvedValue(0);
      const resultado = await cambiarEstadoRolService(3, 'inactivo', 1);
      expect(resultado.estado).toBe('inactivo');
    });

    test('409: no inactivar rol con usuarios activos (RF-ROL-10)', async () => {
      obtenerRolPorId.mockResolvedValue({ id_rol: 3, nombre_rol: 'X' });
      contarUsuariosDeRol.mockResolvedValue(1);
      await expect(cambiarEstadoRolService(3, 'inactivo', 1))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'ROL_CON_USUARIOS_ACTIVOS' });
    });
  });

  describe('HU-07 — Eliminar rol', () => {
    test('éxito: elimina rol sin usuarios', async () => {
      obtenerRolPorId.mockResolvedValue({ id_rol: 4, nombre_rol: 'X' });
      contarUsuariosDeRol.mockResolvedValue(0);
      const resultado = await eliminarRolService(4, 1);
      expect(eliminarRol).toHaveBeenCalledWith(4);
      expect(resultado.mensaje).toBe('Se ha eliminado correctamente el rol');
    });

    test('409: rol con usuarios asociados (RF-ROL-11)', async () => {
      obtenerRolPorId.mockResolvedValue({ id_rol: 4, nombre_rol: 'X' });
      contarUsuariosDeRol.mockResolvedValue(2);
      await expect(eliminarRolService(4, 1))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'ROL_CON_USUARIOS' });
    });
  });

  describe('HU-08/HU-09/HU-11 — Permisos de rol', () => {
    test('asigna permisos a rol', async () => {
      obtenerRolPorId
        .mockResolvedValueOnce({ id_rol: 1, nombre_rol: 'R', permisos: [] })
        .mockResolvedValueOnce({
          id_rol: 1,
          nombre_rol: 'R',
          permisos: [{ id_permiso: 1 }, { id_permiso: 2 }],
        });
      const resultado = await asignarPermisosService(1, [1, 2], 1);
      expect(asociarPermisosARol).toHaveBeenCalledWith(1, [1, 2]);
      expect(resultado.permisos.length).toBe(2);
    });

    test('409: no retirar el último permiso (RF-ROL-17)', async () => {
      obtenerRolPorId.mockResolvedValue({
        id_rol: 1, nombre_rol: 'R',
        permisos: [{ id_permiso: 1, nombre: 'p1' }],
      });
      contarPermisosDeRol.mockResolvedValue(1);
      await expect(retirarPermisoService(1, 1, 1))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'ULTIMO_PERMISO' });
    });

    test('lista permisos de un rol paginada', async () => {
      obtenerRolPorId.mockResolvedValue({ id_rol: 1, nombre_rol: 'R', permisos: [] });
      const resultado = await listarPermisosDeRolService(1, { page: 1, limit: 10, q: '' });
      expect(resultado.meta.total).toBe(0);
    });
  });
});
