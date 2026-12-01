/**
 * Pruebas unitarias con mocks — Spec 010: Créditos y abonos
 * NO requieren conexión a MySQL. Se simulan los repositorios para probar
 * reglas de negocio, transacciones, validaciones, saldos y errores.
 */

// Mock del pool de BD para evitar conexión real a MySQL en transacciones.
const mockConnectionQuery = jest.fn();
const mockConnection = {
  beginTransaction: jest.fn().mockResolvedValue(undefined),
  commit: jest.fn().mockResolvedValue(undefined),
  rollback: jest.fn().mockResolvedValue(undefined),
  release: jest.fn(),
  query: mockConnectionQuery,
};
const mockPool = { getConnection: jest.fn().mockResolvedValue(mockConnection), query: jest.fn() };

jest.mock('../src/config/db', () => ({ pool: mockPool }));

jest.mock('../src/modules/creditos-abonos/creditos.repository', () => ({
  crearCredito: jest.fn(),
  obtenerCreditoPorId: jest.fn(),
  listarCreditos: jest.fn(),
  cambiarEstadoCredito: jest.fn(),
  anularCredito: jest.fn(),
  obtenerClienteParaCredito: jest.fn(),
  obtenerCreditoPorId: jest.fn(),
  obtenerCreditosPorVencer: jest.fn(),
  obtenerCreditosVencidos: jest.fn(),
  obtenerCreditoActivoPorCliente: jest.fn(),
  registrarRecordatorio: jest.fn(),
}));

jest.mock('../src/modules/creditos-abonos/abonos.repository', () => ({
  crearAbono: jest.fn(),
  obtenerAbonoPorId: jest.fn(),
  listarAbonos: jest.fn(),
  verificarAbono: jest.fn(),
  anularAbono: jest.fn(),
  obtenerAbonosPendientes: jest.fn(),
  obtenerSaldoPedido: jest.fn(),
  actualizarSaldoPedido: jest.fn(),
  actualizarSaldoCredito: jest.fn(),
  obtenerCreditoPorPedido: jest.fn(),
}));

const {
  crearCredito, obtenerCreditoPorId, listarCreditos, cambiarEstadoCredito,
  anularCredito, obtenerClienteParaCredito, obtenerCreditoActivoPorCliente,
  obtenerCreditosPorVencer,
} = require('../src/modules/creditos-abonos/creditos.repository');

const {
  crearAbono, obtenerAbonoPorId, listarAbonos, verificarAbono, anularAbono,
  obtenerSaldoPedido, actualizarSaldoPedido, actualizarSaldoCredito, obtenerCreditoPorPedido,
} = require('../src/modules/creditos-abonos/abonos.repository');

const {
  crearCreditoService, listarCreditosService, cambiarEstadoCreditoService,
  anularCreditoService, obtenerMisCreditosService, obtenerCreditosVencidosService,
} = require('../src/modules/creditos-abonos/creditos.service');

const {
  registrarAbonoBodega, registrarAbonoCliente, verificarAbonoService,
  anularAbonoService, listarAbonosService, obtenerAbonoPorIdService,
} = require('../src/modules/creditos-abonos/abonos.service');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'creditos-route-test-secret';

const express = require('express');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const creditosRouter = require('../src/modules/creditos-abonos/creditos.routes');
const { errorHandler } = require('../src/middlewares/errorHandler');

const creditosApp = express();
creditosApp.use(creditosRouter);
creditosApp.use(errorHandler);

const Usuario_id = 1;

function resetMocks() {
  jest.clearAllMocks();
  mockConnectionQuery.mockResolvedValue([]);
}

describe('Spec 010 — Créditos y abonos (mocks, sin MySQL)', () => {
  beforeEach(resetMocks);

  test('GET /creditos/por-vencer no se interpreta como GET /creditos/:id', async () => {
    obtenerCreditosPorVencer.mockResolvedValue([{ id: 9 }]);
    const token = jwt.sign(
      { id: 1, rol: 'Administrador', permisos: [] },
      process.env.JWT_SECRET
    );

    const res = await request(creditosApp)
      .get('/creditos/por-vencer?dias=5')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([{ id: 9 }]);
    expect(obtenerCreditosPorVencer).toHaveBeenCalledWith(5);
  });

  describe('identidad Cliente pendiente de vínculo con módulo 008', () => {
    test('bloquea consulta de abonos del Cliente hasta definir el vínculo', async () => {
      await expect(listarAbonosService({}, 'Cliente', Usuario_id))
        .rejects.toMatchObject({ statusCode: 501, errorCode: 'CLIENTE_NO_VINCULADO' });
      await expect(obtenerAbonoPorIdService(1, 'Cliente', Usuario_id))
        .rejects.toMatchObject({ statusCode: 501, errorCode: 'CLIENTE_NO_VINCULADO' });
    });
  });

  describe('crearCreditoService (HU-80)', () => {
    test('debe crear crédito solo para Administrador y cliente mayorista activo', async () => {
      obtenerClienteParaCredito.mockResolvedValue({
        id: 1, estado_cliente: 1, tipo_cliente: 'Mayorista'
      });
      obtenerCreditoActivoPorCliente.mockResolvedValue(null);
      crearCredito.mockResolvedValue(10);
      obtenerCreditoPorId.mockResolvedValue({
        id: 10, codigo: 'CRE-000010', Clientes_id: 1, cupo_maximo: 5000000,
        saldo_pendiente: 0, estado_credito: 'habilitado',
      });

      const resultado = await crearCreditoService({
        Clientes_id: 1, cupo_maximo: 5000000, cuotas: 12, fecha_inicio: '2026-09-01',
        plazo_meses: 12, condiciones: 'Pago mensual', dia_pago: 5,
      }, Usuario_id, 'Administrador');

      expect(crearCredito).toHaveBeenCalled();
      expect(resultado.estado_credito).toBe('habilitado');
    });

    test('debe rechazar créditos para clientes no elegibles', async () => {
      obtenerClienteParaCredito.mockResolvedValue({
        id: 1, estado_cliente: 1, tipo_cliente: 'Detal'
      });

      await expect(crearCreditoService({
        Clientes_id: 1, cupo_maximo: 5000000, cuotas: 12, fecha_inicio: '2026-09-01'
      }, Usuario_id, 'Administrador')).rejects.toMatchObject({
        statusCode: 409, errorCode: 'CLIENTE_NO_ELEGIBLE'
      });
      expect(crearCredito).not.toHaveBeenCalled();
    });

    test('debe rechazar un segundo crédito habilitado para el mismo cliente', async () => {
      obtenerClienteParaCredito.mockResolvedValue({
        id: 1, estado_cliente: 1, tipo_cliente: 'Mayorista'
      });
      obtenerCreditoActivoPorCliente.mockResolvedValue({ id: 9 });

      await expect(crearCreditoService({
        Clientes_id: 1, cupo_maximo: 5000000, cuotas: 12, fecha_inicio: '2026-09-01'
      }, Usuario_id, 'Administrador')).rejects.toMatchObject({
        statusCode: 409, errorCode: 'CREDITO_ACTIVO_EXISTENTE'
      });
      expect(crearCredito).not.toHaveBeenCalled();
    });

    test('debe rechazar a Vendedor intentando crear crédito (403)', async () => {
      await expect(crearCreditoService({ Clientes_id: 1, cupo_maximo: 5000000 }, Usuario_id, 'Vendedor'))
        .rejects.toMatchObject({ statusCode: 403, errorCode: 'ACCESS_DENIED' });
    });
  });

  describe('cambiarEstadoCreditoService (HU-84)', () => {
    test('debe reservar la anulación al endpoint con motivo (422)', async () => {
      await expect(cambiarEstadoCreditoService(1, 'anulado', undefined, Usuario_id, 'Administrador'))
        .rejects.toMatchObject({ statusCode: 422, errorCode: 'ESTADO_INVALIDO' });
      expect(mockPool.getConnection).not.toHaveBeenCalled();
    });

    test('debe impedir finalizar crédito con saldo pendiente (409, RF-CRE-07)', async () => {
      obtenerCreditoPorId.mockResolvedValue({ id: 1, saldo_pendiente: 100000, estado_credito: 'habilitado' });

      await expect(cambiarEstadoCreditoService(1, 'finalizado', 'motivo', Usuario_id, 'Administrador'))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'SALDO_PENDIENTE' });
    });

    test('debe rechazar a Vendedor cambiando estado de crédito (403)', async () => {
      await expect(cambiarEstadoCreditoService(1, 'habilitado', 'motivo', Usuario_id, 'Vendedor'))
        .rejects.toMatchObject({ statusCode: 403, errorCode: 'ACCESS_DENIED' });
    });
  });

  describe('anularCreditoService (HU-85)', () => {
    test('debe anular crédito solo para Administrador', async () => {
      anularCredito.mockResolvedValue(true);
      obtenerCreditoPorId.mockResolvedValue({ id: 1, estado_credito: 'anulado', saldo_pendiente: 100000 });

      const resultado = await anularCreditoService(1, 'Motivo de anulación', Usuario_id, 'Administrador');

      expect(anularCredito).toHaveBeenCalledWith(
        1, 'Motivo de anulación', Usuario_id, expect.any(Object)
      );
      expect(resultado.estado_credito).toBe('anulado');
    });

    test('debe rechazar a Vendedor anulando crédito (403)', async () => {
      await expect(anularCreditoService(1, 'motivo', Usuario_id, 'Vendedor'))
        .rejects.toMatchObject({ statusCode: 403, errorCode: 'ACCESS_DENIED' });
    });
  });

  describe('registrarAbonoBodega (HU-87)', () => {
    test('debe registrar abono pagado y afectar saldos del pedido y del crédito (transacción)', async () => {
      obtenerSaldoPedido.mockResolvedValue({
        id: 1, Clientes_id: 1, metodo_pago: 'credito',
        total: 900000, total_abonado: 0, saldo: 900000
      });
      crearAbono.mockResolvedValue(20);
      obtenerAbonoPorId.mockResolvedValue({ id: 20, monto: 300000, estado: 'pagado', id_pedido: 1 });
      obtenerCreditoPorPedido.mockResolvedValue({ id: 7, saldo_pendiente: 900000 });
      actualizarSaldoPedido.mockResolvedValue(true);
      actualizarSaldoCredito.mockResolvedValue(true);

      const resultado = await registrarAbonoBodega({
        id_pedido: 1, monto: 300000, metodo_pago: 'transferencia',
        soporte_url: 'https://ejemplo.com/soporte.pdf', id_cliente: 1,
      }, Usuario_id);

      expect(crearAbono).toHaveBeenCalledWith(
        expect.objectContaining({
          estado: 'pagado',
          registrado_por: 'bodega',
          monto: 300000,
          Credito_id: 7
        }),
        expect.any(Object)
      );
      expect(actualizarSaldoPedido).toHaveBeenCalledWith(1, 300000, 600000, expect.any(Object));
      expect(actualizarSaldoCredito).toHaveBeenCalledWith(7, 600000, expect.any(Object));
      expect(resultado.estado).toBe('pagado');
    });

    test('debe informar bloqueo SQL para abonos de pedidos sin crédito (501)', async () => {
      obtenerSaldoPedido.mockResolvedValue({
        id: 1, Clientes_id: 1, metodo_pago: 'efectivo',
        total: 900000, total_abonado: 0, saldo: 900000
      });

      await expect(registrarAbonoBodega({
        id_pedido: 1, monto: 100000, metodo_pago: 'transferencia', id_cliente: 1,
      }, Usuario_id)).rejects.toMatchObject({
        statusCode: 501, errorCode: 'ABONO_SCHEMA_INCOMPATIBLE'
      });
      expect(crearAbono).not.toHaveBeenCalled();
    });

    test('debe rechazar abono mayor al saldo del pedido (422, RN-20)', async () => {
      obtenerSaldoPedido.mockResolvedValue({
        id: 1, Clientes_id: 1, metodo_pago: 'efectivo',
        total: 900000, total_abonado: 0, saldo: 900000
      });

      await expect(registrarAbonoBodega({
        id_pedido: 1, monto: 1000000, metodo_pago: 'transferencia', id_cliente: 1,
      }, Usuario_id))
        .rejects.toMatchObject({ statusCode: 422, errorCode: 'ABONO_EXCEDE_SALDO' });
    });

    test('debe rechazar abono de valor 0 (422)', async () => {
      obtenerSaldoPedido.mockResolvedValue({
        id: 1, Clientes_id: 1, metodo_pago: 'efectivo',
        total: 900000, total_abonado: 0, saldo: 900000
      });

      await expect(registrarAbonoBodega({
        id_pedido: 1, monto: 0, metodo_pago: 'efectivo', id_cliente: 1,
      }, Usuario_id))
        .rejects.toMatchObject({ statusCode: 422 });
    });
  });

  describe('registrarAbonoCliente (HU-88)', () => {
    test('debe registrar abono de cliente con estado pendiente (no afecta saldos)', async () => {
      obtenerSaldoPedido.mockResolvedValue({
        id: 1, Clientes_id: 1, metodo_pago: 'credito',
        total: 900000, total_abonado: 0, saldo: 900000
      });
      obtenerCreditoPorPedido.mockResolvedValue({ id: 7, saldo_pendiente: 900000 });
      crearAbono.mockResolvedValue(21);
      obtenerAbonoPorId.mockResolvedValue({ id: 21, monto: 300000, estado: 'pendiente', id_pedido: 1 });

      const resultado = await registrarAbonoCliente({
        id_pedido: 1, monto: 300000, metodo_pago: 'transferencia', soporte_url: 'https://ejemplo.com/s.pdf', id_cliente: 1,
      }, Usuario_id);

      expect(crearAbono).toHaveBeenCalledWith(
        expect.objectContaining({ estado: 'pendiente', registrado_por: 'cliente' }),
        expect.any(Object)
      );
      expect(actualizarSaldoPedido).not.toHaveBeenCalled();
      expect(actualizarSaldoCredito).not.toHaveBeenCalled();
      expect(resultado.estado).toBe('pendiente');
    });
  });

  describe('verificarAbonoService (HU-88)', () => {
    test('debe exigir motivo al rechazar abono antes de iniciar transacción', async () => {
      await expect(verificarAbonoService(1, 'anulado', undefined, Usuario_id))
        .rejects.toMatchObject({ statusCode: 422, errorCode: 'MOTIVO_REQUERIDO' });
      expect(mockPool.getConnection).not.toHaveBeenCalled();
    });

    test('debe verificar abono pendiente, pasarlo a pagado y aplicar al saldo', async () => {
      const abono = { id: 1, estado: 'pendiente', monto: 300000, id_pedido: 1 };
      obtenerAbonoPorId.mockResolvedValue(abono);
      verificarAbono.mockResolvedValue(true);
      obtenerSaldoPedido.mockResolvedValue({
        id: 1, Clientes_id: 1, metodo_pago: 'efectivo',
        total: 900000, total_abonado: 0, saldo: 900000
      });
      actualizarSaldoPedido.mockResolvedValue(true);
      obtenerCreditoPorPedido.mockResolvedValue(null);
      obtenerAbonoPorId.mockResolvedValueOnce(abono).mockResolvedValueOnce({ ...abono, estado: 'pagado' });

      const resultado = await verificarAbonoService(1, 'pagado', 'Verificado', Usuario_id);

      expect(verificarAbono).toHaveBeenCalledWith(1, 'pagado', 'Verificado', Usuario_id, expect.any(Object));
      expect(actualizarSaldoPedido).toHaveBeenCalledWith(1, 300000, 600000, expect.any(Object));
      expect(resultado.estado).toBe('pagado');
    });

    test('debe rechazar verificar abono que ya no está pendiente (409)', async () => {
      obtenerAbonoPorId.mockResolvedValue({ id: 1, estado: 'pagado' });

      await expect(verificarAbonoService(1, 'pagado', 'motivo', Usuario_id))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'ABONO_NO_PENDIENTE' });
    });

    test('debe rechazar abono sin saldo (no aplica saldos al verificar)', async () => {
      const abono = { id: 1, estado: 'pendiente', monto: 300000, id_pedido: 1 };
      obtenerAbonoPorId.mockResolvedValue(abono);
      verificarAbono.mockResolvedValue(true);
      obtenerSaldoPedido.mockResolvedValue({ id: 1, total: 900000, total_abonado: 0, saldo: 900000 });
      actualizarSaldoPedido.mockResolvedValue(true);
      obtenerCreditoPorPedido.mockResolvedValue(null);
      obtenerAbonoPorId.mockResolvedValueOnce(abono).mockResolvedValueOnce({ ...abono, estado: 'anulado' });

      await verificarAbonoService(1, 'anulado', 'Rechazado', Usuario_id);

      expect(actualizarSaldoPedido).not.toHaveBeenCalled();
    });
  });

  describe('anularAbonoService (HU-92)', () => {
    test('debe anular abono pagado y restituir saldos del pedido y del crédito (RN-21)', async () => {
      const abono = { id: 1, estado: 'pagado', monto: 300000, id_pedido: 1, Credito_id: 7 };
      obtenerAbonoPorId.mockResolvedValue(abono);
      obtenerSaldoPedido.mockResolvedValue({
        id: 1, Clientes_id: 1, metodo_pago: 'credito',
        total: 900000, total_abonado: 300000, saldo: 600000
      });
      actualizarSaldoPedido.mockResolvedValue(true);
      obtenerCreditoPorId.mockResolvedValue({ id: 7, saldo_pendiente: 600000 });
      actualizarSaldoCredito.mockResolvedValue(true);
      anularAbono.mockResolvedValue(true);
      obtenerAbonoPorId.mockResolvedValueOnce(abono).mockResolvedValueOnce({ ...abono, estado: 'anulado' });

      const resultado = await anularAbonoService(1, 'Error de registro', Usuario_id, 'Administrador');

      expect(actualizarSaldoPedido).toHaveBeenCalledWith(1, 0, 900000, expect.any(Object));
      expect(actualizarSaldoCredito).toHaveBeenCalledWith(7, 900000, expect.any(Object));
      expect(obtenerCreditoPorId).toHaveBeenCalledWith(7, expect.any(Object), true);
      expect(anularAbono).toHaveBeenCalledWith(1, 'Error de registro', Usuario_id, expect.any(Object));
      expect(resultado.estado).toBe('anulado');
    });

    test('debe anular abono pendiente sin afectar saldos (nunca se aplicaron)', async () => {
      const abono = { id: 1, estado: 'pendiente', monto: 300000, id_pedido: 1 };
      obtenerAbonoPorId.mockResolvedValue(abono);
      anularAbono.mockResolvedValue(true);
      obtenerAbonoPorId.mockResolvedValueOnce(abono).mockResolvedValueOnce({ ...abono, estado: 'anulado' });

      const resultado = await anularAbonoService(1, 'motivo', Usuario_id, 'Administrador');

      expect(actualizarSaldoPedido).not.toHaveBeenCalled();
      expect(actualizarSaldoCredito).not.toHaveBeenCalled();
      expect(resultado.estado).toBe('anulado');
    });

    test('debe impedir anular abono ya anulado (409)', async () => {
      obtenerAbonoPorId.mockResolvedValue({ id: 1, estado: 'anulado' });

      await expect(anularAbonoService(1, 'motivo', Usuario_id, 'Administrador'))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'ABONO_YA_ANULADO' });
    });
  });
});
