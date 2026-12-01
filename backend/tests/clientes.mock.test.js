/**
 * Pruebas unitarias con mocks — Spec 008: Clientes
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
jest.mock('../src/modules/clientes/clientes.repository', () => ({
  listarClientes: jest.fn(),
  obtenerClientePorId: jest.fn(),
  existeClienteConDocumento: jest.fn(),
  tipoClienteExiste: jest.fn(),
  contarPedidosDeCliente: jest.fn(),
  crearCliente: jest.fn(),
  editarCliente: jest.fn(),
  cambiarEstadoCliente: jest.fn(),
  eliminarCliente: jest.fn(),
}));
jest.mock('../src/utils/historial', () => ({ registrarHistorial: jest.fn().mockResolvedValue(1) }));

const {
  obtenerClientePorId, existeClienteConDocumento, tipoClienteExiste,
  contarPedidosDeCliente, crearCliente, editarCliente, cambiarEstadoCliente, eliminarCliente,
  listarClientes,
} = require('../src/modules/clientes/clientes.repository');

const {
  crearClienteService, listarClientesService, obtenerClienteService,
  editarClienteService, eliminarClienteService, cambiarEstadoClienteService,
} = require('../src/modules/clientes/clientes.service');

function resetMocks() {
  jest.clearAllMocks();
  listarClientes.mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0 } });
  obtenerClientePorId.mockResolvedValue(null);
  existeClienteConDocumento.mockResolvedValue(false);
  tipoClienteExiste.mockResolvedValue({ id: 2, nombre: 'Al Detal' });
  contarPedidosDeCliente.mockResolvedValue(0);
  crearCliente.mockResolvedValue(22);
  editarCliente.mockResolvedValue(true);
  cambiarEstadoCliente.mockResolvedValue(true);
  eliminarCliente.mockResolvedValue(true);
}

describe('Spec 008 — Clientes (mocks, sin MySQL)', () => {
  beforeEach(resetMocks);

  describe('HU-60 — Crear cliente', () => {
    const datos = {
      tipo_cliente: 'mayorista', tipo_documento: 'NIT', numero_documento: '890123456',
      nombre_contacto: 'Ana', apellido: 'Gómez', correo: 'contacto@ropabella.com',
      telefono: '3201112233', direccion: 'Cra 10', ciudad: 'Medellín',
      acepta_tratamiento_datos: true,
    };

    test('501: alta completa bloqueada porque el esquema no persiste los campos requeridos', async () => {
      tipoClienteExiste.mockResolvedValue({ id: 1, nombre: 'Mayorista' });
      await expect(crearClienteService(datos, 1))
        .rejects.toMatchObject({ statusCode: 501, errorCode: 'CLIENTE_PENDIENTE_MIGRACION' });
      expect(crearCliente).not.toHaveBeenCalled();
    });

    test('501: alta detal también requiere persistir dirección y autorización', async () => {
      await expect(crearClienteService({ ...datos, tipo_cliente: 'detal' }, 1))
        .rejects.toMatchObject({ statusCode: 501, errorCode: 'CLIENTE_PENDIENTE_MIGRACION' });
    });

    test('409: documento duplicado (RF-CLI-01/RN-13)', async () => {
      existeClienteConDocumento.mockResolvedValue(true);
      await expect(crearClienteService(datos, 1))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'DOCUMENTO_DUPLICADO' });
    });

    test('422: tipo de cliente inválido', async () => {
      await expect(crearClienteService({ ...datos, tipo_cliente: 'mayor' }, 1))
        .rejects.toMatchObject({ statusCode: 422, errorCode: 'TIPO_CLIENTE_INVALIDO' });
    });
  });

  describe('HU-61/HU-62 — Listar y buscar', () => {
    test('listado paginado con filtro tipo', async () => {
      listarClientes.mockResolvedValue({
        data: [{ id_cliente: 1, tipo_cliente: 'Mayorista' }],
        meta: { page: 1, limit: 10, total: 1 },
      });
      const resultado = await listarClientesService({ page: 1, limit: 10, tipo: 'mayorista' });
      expect(resultado.meta.total).toBe(1);
    });
  });

  describe('HU-63 — Detalle', () => {
    test('devuelve cliente con crédito y últimos pedidos', async () => {
      obtenerClientePorId.mockResolvedValue({
        id_cliente: 1, tipo_cliente: 'Mayorista', credito: { id_credito: 1, saldo_pendiente: 640000 },
        pedidos: [],
      });
      const cliente = await obtenerClienteService(1);
      expect(cliente.credito.saldo_pendiente).toBe(640000);
    });

    test('404: cliente inexistente', async () => {
      await expect(obtenerClienteService(999)).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  describe('HU-65 — Eliminar', () => {
    test('409: cliente con pedidos no se elimina (RN-13)', async () => {
      obtenerClientePorId.mockResolvedValue({ id_cliente: 1, numero_documento: '890123456' });
      contarPedidosDeCliente.mockResolvedValue(3);
      await expect(eliminarClienteService(1, 1))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'CLIENTE_CON_PEDIDOS' });
    });

    test('éxito: eliminar sin pedidos', async () => {
      obtenerClientePorId.mockResolvedValue({ id_cliente: 1, numero_documento: '890123456' });
      const resultado = await eliminarClienteService(1, 1);
      expect(resultado.mensaje).toBe('Cliente eliminado correctamente');
    });
  });

  describe('HU-66 — Cambiar estado', () => {
    test('éxito: desactiva cliente', async () => {
      obtenerClientePorId.mockResolvedValue({ id_cliente: 1 });
      const resultado = await cambiarEstadoClienteService(1, 'inactivo', 1);
      expect(resultado.estado).toBe('inactivo');
    });
  });
});
