/**
 * Pruebas unitarias con mocks — Spec 002: Gestión de usuarios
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
jest.mock('../src/modules/usuarios/usuarios.repository', () => ({
  listarUsuarios: jest.fn(),
  obtenerUsuarioPorId: jest.fn(),
  obtenerUsuarioPorCorreo: jest.fn(),
  existeUsuarioConCorreo: jest.fn(),
  existeUsuarioConDocumento: jest.fn(),
  existeRol: jest.fn(),
  contarDependenciasUsuario: jest.fn(),
  crearUsuario: jest.fn(),
  editarUsuario: jest.fn(),
  cambiarEstadoUsuario: jest.fn(),
  eliminarUsuario: jest.fn(),
  contarAdministradoresActivos: jest.fn(),
}));
jest.mock('../src/utils/historial', () => ({ registrarHistorial: jest.fn().mockResolvedValue(1) }));
jest.mock('bcryptjs', () => ({ hash: jest.fn().mockResolvedValue('hash_bcrypt_falso') }));

const {
  listarUsuarios, obtenerUsuarioPorId, existeUsuarioConCorreo, existeUsuarioConDocumento,
  existeRol, contarDependenciasUsuario, crearUsuario, editarUsuario, cambiarEstadoUsuario,
  eliminarUsuario, contarAdministradoresActivos,
} = require('../src/modules/usuarios/usuarios.repository');

const {
  crearUsuarioService, listarUsuariosService, obtenerUsuarioService, editarUsuarioService,
  editarMiPerfilService, cambiarEstadoUsuarioService, eliminarUsuarioService,
} = require('../src/modules/usuarios/usuarios.service');

function resetMocks() {
  jest.clearAllMocks();
  listarUsuarios.mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0 } });
  obtenerUsuarioPorId.mockResolvedValue(null);
  existeUsuarioConCorreo.mockResolvedValue(false);
  existeUsuarioConDocumento.mockResolvedValue(false);
  existeRol.mockResolvedValue(true);
  contarDependenciasUsuario.mockResolvedValue({ pedidos: 0 });
  crearUsuario.mockResolvedValue(10);
  editarUsuario.mockResolvedValue(true);
  cambiarEstadoUsuario.mockResolvedValue(true);
  eliminarUsuario.mockResolvedValue(true);
  contarAdministradoresActivos.mockResolvedValue(2);
}

describe('Spec 002 — Gestión de usuarios (mocks, sin MySQL)', () => {
  beforeEach(resetMocks);

  describe('HU-12 — Crear usuario', () => {
    const datos = {
      nombre: 'María', apellido: 'Vendedora', tipo_documento: 'CC', documento: '1009998877',
      correo: 'maria@elhueco.com', id_rol: 2, contrasena: 'Clave123!',
    };

    test('éxito: crea usuario con contraseña hasheada (bcrypt)', async () => {
      const resultado = await crearUsuarioService(datos, 1);
      expect(crearUsuario).toHaveBeenCalled();
      const call = crearUsuario.mock.calls[0][0];
      expect(call.contrasena_hash).toBe('hash_bcrypt_falso');
      expect(resultado.mensaje).toBe('Usuario creado correctamente');
    });

    test('409: correo duplicado (RF-USR-01/RN-03)', async () => {
      existeUsuarioConCorreo.mockResolvedValue(true);
      await expect(crearUsuarioService(datos, 1))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'CORREO_DUPLICADO' });
    });

    test('422: contraseña sin política de complejidad (RN-04)', async () => {
      await expect(crearUsuarioService({ ...datos, contrasena: 'deb1' }, 1))
        .rejects.toMatchObject({ statusCode: 422, errorCode: 'CONTRASENA_POLICIA' });
    });

    test('422: campos obligatorios vacíos', async () => {
      await expect(crearUsuarioService({ nombre: '' }, 1))
        .rejects.toMatchObject({ statusCode: 422 });
    });
  });

  describe('HU-13/HU-14 — Listar y buscar usuarios', () => {
    test('listado paginado con filtros', async () => {
      listarUsuarios.mockResolvedValue({
        data: [{ id_usuario: 1, correo: 'a@b.com', rol: 'Vendedor' }],
        meta: { page: 1, limit: 10, total: 1 },
      });
      const resultado = await listarUsuariosService({ page: 1, limit: 10, rol: 2, q: 'maria' });
      expect(listarUsuarios).toHaveBeenCalledWith(
        { page: 1, limit: 10, rol: 2, estado: undefined, q: 'maria' }
      );
      expect(resultado.meta.total).toBe(1);
    });
  });

  describe('HU-15/HU-16 — Detalle y edición', () => {
    test('éxito: editar usuario (admin)', async () => {
      obtenerUsuarioPorId.mockResolvedValue({ id: 7, correo: 'a@b.com' });
      const resultado = await editarUsuarioService(7, { telefono: '3100000000' }, 1);
      expect(editarUsuario).toHaveBeenCalled();
      expect(resultado.mensaje).toBe('Usuario modificado correctamente');
    });

    test('404: usuario inexistente', async () => {
      await expect(obtenerUsuarioService(999)).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  describe('HU-20 — Editar mi perfil', () => {
    test('no permite cambiar documento, ubicación ni rol (RF-USR-11)', async () => {
      obtenerUsuarioPorId.mockResolvedValue({
        id: 7, documento: '111', correo: 'a@b.com', direccion: 'calle 1', rol: 'Vendedor',
      });
      const resultado = await editarMiPerfilService(7, {
        nombre: 'Ana', documento: '999', rol: 1,
      });
      const call = editarUsuario.mock.calls[0][1];
      expect(call.documento).toBeUndefined();
      expect(call.id_rol).toBeUndefined();
      expect(call.nombre).toBe('Ana');
      expect(resultado.mensaje).toBe('El usuario ha sido modificado correctamente');
    });
  });

  describe('HU-17 — Cambiar estado', () => {
    test('éxito: admin cambia estado', async () => {
      obtenerUsuarioPorId.mockResolvedValue({ id: 7, rol: 'Vendedor', estado: 1 });
      const resultado = await cambiarEstadoUsuarioService(7, 0, 1);
      expect(resultado.estado).toBe(0);
    });
  });

  describe('HU-18 — Eliminar usuario', () => {
    test('409: no eliminar al único Administrador (RF-USR-09)', async () => {
      obtenerUsuarioPorId.mockResolvedValue({ id: 1, rol: 'Administrador', estado: 1 });
      contarAdministradoresActivos.mockResolvedValue(1);
      await expect(eliminarUsuarioService(1, 2))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'UNICO_ADMINISTRADOR' });
    });

    test('409: usuario con dependencias (pedidos)', async () => {
      obtenerUsuarioPorId.mockResolvedValue({ id: 5, rol: 'Vendedor', estado: 1 });
      contarDependenciasUsuario.mockResolvedValue({ pedidos: 2 });
      await expect(eliminarUsuarioService(5, 1))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'USUARIO_CON_DEPENDENCIAS' });
    });

    test('éxito: eliminar usuario sin dependencias', async () => {
      obtenerUsuarioPorId.mockResolvedValue({ id: 6, rol: 'Vendedor', estado: 1 });
      const resultado = await eliminarUsuarioService(6, 1);
      expect(eliminarUsuario).toHaveBeenCalledWith(6);
    });
  });
});
