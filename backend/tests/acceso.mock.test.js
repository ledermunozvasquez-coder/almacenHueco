/**
 * Pruebas unitarias con mocks — Spec 003: Gestión de acceso
 * NO requieren conexión a MySQL.
 */

process.env.JWT_SECRET = 'secret-for-tests';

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
  obtenerUsuarioPorCorreo: jest.fn(),
  existeUsuarioConCorreo: jest.fn(),
  existeUsuarioConDocumento: jest.fn(),
}));
jest.mock('../src/modules/acceso/auth.repository', () => ({
  crearTokenRecuperacion: jest.fn().mockResolvedValue(1),
  obtenerTokenRecuperacion: jest.fn(),
  marcarTokenRecuperacionUsado: jest.fn().mockResolvedValue(undefined),
  actualizarContrasenaUsuario: jest.fn().mockResolvedValue(undefined),
  obtenerRolPorNombre: jest.fn(),
  obtenerTipoClientePorNombre: jest.fn(),
  crearUsuarioCliente: jest.fn().mockResolvedValue(20),
  crearFichaCliente: jest.fn().mockResolvedValue(30),
}));
jest.mock('../src/utils/historial', () => ({ registrarHistorial: jest.fn().mockResolvedValue(1) }));
jest.mock('bcryptjs', () => ({
  hash: jest.fn().mockResolvedValue('hash_bcrypt'),
  compare: jest.fn().mockResolvedValue(true),
}));
jest.mock('jsonwebtoken', () => ({ sign: jest.fn().mockReturnValue('jwt_token_falso') }));

const { obtenerUsuarioPorCorreo } = require('../src/modules/usuarios/usuarios.repository');
const {
  existeUsuarioConCorreo,
  existeUsuarioConDocumento,
} = require('../src/modules/usuarios/usuarios.repository');
const {
  crearTokenRecuperacion, obtenerTokenRecuperacion, obtenerRolPorNombre,
  marcarTokenRecuperacionUsado, obtenerTipoClientePorNombre, crearUsuarioCliente, crearFichaCliente,
} = require('../src/modules/acceso/auth.repository');

const {
  loginService, logoutService, recuperarService, restablecerService, registroService,
  obtenerEstadoIntentos,
} = require('../src/modules/acceso/auth.service');

function resetMocks() {
  jest.clearAllMocks();
  require('bcryptjs').compare.mockResolvedValue(true);
  obtenerUsuarioPorCorreo.mockResolvedValue({
    id_usuario: 1, nombre: 'Clara', apellido: 'El Hueco', correo: 'clara@elhueco.com',
    rol: 'Administrador', contrasena_hash: 'hash_bcrypt', estado: 1,
  });
  existeUsuarioConCorreo.mockResolvedValue(false);
  existeUsuarioConDocumento.mockResolvedValue(false);
  obtenerRolPorNombre.mockResolvedValue({ id: 3, nombre: 'Cliente' });
  obtenerTipoClientePorNombre.mockResolvedValue({ id: 2, nombre: 'Al Detal' });
  crearUsuarioCliente.mockResolvedValue(20);
  crearFichaCliente.mockResolvedValue(30);
  crearTokenRecuperacion.mockResolvedValue(1);
  obtenerTokenRecuperacion.mockResolvedValue(null);
  // limpiar intentos y tokens revocados
  const auth = require('../src/middlewares/auth');
  auth.tokensRevocados.clear();
}

describe('Spec 003 — Gestión de acceso (mocks, sin MySQL)', () => {
  beforeEach(resetMocks);

  describe('HU-22 — Iniciar sesión', () => {
    test('éxito: credenciales correctas devuelven token JWT (8h)', async () => {
      const resultado = await loginService({ correo: 'clara@elhueco.com', password: 'Admin123!' });
      expect(resultado.token).toBe('jwt_token_falso');
      expect(resultado.usuario.rol).toBe('Administrador');
      expect(resultado.mensaje).toBe('Sesión iniciada');
      expect(require('jsonwebtoken').sign).toHaveBeenCalledWith(
        expect.objectContaining({ id: 1, rol: 'Administrador' }),
        expect.any(String),
        { expiresIn: expect.any(String) }
      );
    });

    test('401: credenciales incorrectas (mensaje genérico)', async () => {
      require('bcryptjs').compare.mockResolvedValue(false);
      await expect(loginService({ correo: 'clara@elhueco.com', password: 'Mal123!' }))
        .rejects.toMatchObject({ statusCode: 401, errorCode: 'CREDENCIALES_INVALIDAS' });
    });

    test('401: cuenta inactiva', async () => {
      obtenerUsuarioPorCorreo.mockResolvedValue({
        id_usuario: 1, correo: 'inactiva@x.com', rol: 'Vendedor',
        contrasena_hash: 'hash', estado: 0,
      });
      await expect(loginService({ correo: 'inactiva@x.com', password: 'X123!' }))
        .rejects.toMatchObject({ statusCode: 401, errorCode: 'CUENTA_INACTIVA' });
    });

    test('423: bloqueo tras 5 intentos fallidos (RNF-SEG-05)', async () => {
      require('bcryptjs').compare.mockResolvedValue(false);
      for (let i = 0; i < 5; i++) {
        try { await loginService({ correo: 'bloqueo@x.com', password: 'Mal123!' }); } catch (e) {}
      }
      await expect(loginService({ correo: 'bloqueo@x.com', password: 'Mal123!' }))
        .rejects.toMatchObject({ statusCode: 423, errorCode: 'CUENTA_BLOQUEADA' });
    });

    test('Administrador recibe todos los permisos del catálogo', async () => {
      const resultado = await loginService({ correo: 'clara@elhueco.com', password: 'Admin123!' });
      expect(resultado.permisos.length).toBeGreaterThan(10);
      expect(resultado.permisos).toContain('ventas_crear');
      expect(resultado.permisos).toContain('roles_crear');
    });
  });

  describe('HU-23 — Cerrar sesión', () => {
    test('revoca el token en el servidor', async () => {
      const resultado = await logoutService('algún_token');
      expect(resultado.mensaje).toBe('Se ha cerrado la sesión correctamente');
      const { estaRevocado } = require('../src/middlewares/auth');
      expect(estaRevocado('algún_token')).toBe(true);
    });
  });

  describe('HU-24/HU-25 — Recuperar y restablecer contraseña', () => {
    test('501: no genera tokens hasta configurar tabla y canal de correo', async () => {
      await expect(recuperarService('existe@elhueco.com'))
        .rejects.toMatchObject({
          statusCode: 501,
          errorCode: 'RECUPERACION_PENDIENTE_CONFIGURACION',
        });
      expect(crearTokenRecuperacion).not.toHaveBeenCalled();
      expect(global.__ULTIMO_TOKEN_RECUPERACION__).toBeUndefined();
    });

    test('restablecer: éxito con token vigente y contraseña válida', async () => {
      const expiraFutura = new Date(Date.now() + 1000 * 60 * 30).toISOString();
      obtenerTokenRecuperacion.mockResolvedValue({
        id_token: 7, id_usuario: 1, usado: 0, expira_en: expiraFutura,
      });
      const resultado = await restablecerService({
        token: 'tok', password: 'NuevaClave123!', confirmacion: 'NuevaClave123!',
      });
      expect(resultado.mensaje).toBe('Se ha restablecido correctamente la contraseña');
      expect(marcarTokenRecuperacionUsado).toHaveBeenCalledWith(7, expect.any(Object));
    });

    test('401: token expirado', async () => {
      obtenerTokenRecuperacion.mockResolvedValue({
        id_token: 7, id_usuario: 1, usado: 0, expira_en: new Date(Date.now() - 1000).toISOString(),
      });
      await expect(restablecerService({ token: 'tok', password: 'NuevaClave123!', confirmacion: 'NuevaClave123!' }))
        .rejects.toMatchObject({ statusCode: 401 });
    });

    test('501: esquema de recuperación ausente', async () => {
      obtenerTokenRecuperacion.mockRejectedValue({ code: 'ER_NO_SUCH_TABLE' });
      await expect(restablecerService({
        token: 'tok', password: 'NuevaClave123!', confirmacion: 'NuevaClave123!',
      })).rejects.toMatchObject({
        statusCode: 501,
        errorCode: 'RECUPERACION_PENDIENTE_MIGRACION',
      });
    });

    test('422: contraseñas no coinciden', async () => {
      await expect(restablecerService({ token: 'tok', password: 'NuevaClave123!', confirmacion: 'Otra123!' }))
        .rejects.toMatchObject({ statusCode: 422 });
    });
  });

  describe('HU-26 — Registrarse como cliente', () => {
    test('501: bloquea registro hasta resolver vínculo de ficha y activación', async () => {
      await expect(registroService({
        tipo_documento: 'CC', numero_documento: '1001112233', nombre: 'Ever',
        apellido: 'Julio', correo: 'ever@email.com', telefono: '3154445566',
        contrasena: 'Clave123!', acepta_tratamiento_datos: true,
      })).rejects.toMatchObject({
        statusCode: 501,
        errorCode: 'REGISTRO_CLIENTE_PENDIENTE_CONTRATO',
      });
      expect(crearUsuarioCliente).not.toHaveBeenCalled();
      expect(crearFichaCliente).not.toHaveBeenCalled();
    });

    test('422: sin autorización de datos (Ley 1581)', async () => {
      await expect(registroService({
        tipo_documento: 'CC', numero_documento: '999', nombre: 'X', apellido: 'Y',
        correo: 'x@x.com', contrasena: 'Clave123!', acepta_tratamiento_datos: false,
      })).rejects.toMatchObject({ statusCode: 422, errorCode: 'AUTORIZACION_DATOS_REQUERIDA' });
    });
  });
});
