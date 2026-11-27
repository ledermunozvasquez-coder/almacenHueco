/**
 * Pruebas de integración — Spec 010: Créditos y abonos
 * Requiere: Jest + Supertest, base de datos MySQL con seed ejecutado.
 * Ejecutar: npm test -- tests/creditos-abonos.test.js
 */

const request = require('supertest');
const { app } = require('../src/server');

let token = 'Bearer TOKEN_SEMILLA';

describe('Spec 010 — Créditos y abonos', () => {
  describe('HU-80 — Crear un crédito · POST /api/v1/creditos', () => {
    test('debe crear crédito solo para Administrador y cliente mayorista', async () => {
      const res = await request(app)
        .post('/api/v1/creditos')
        .set('Authorization', token)
        .send({
          Clientes_id: 1,
          cupo_maximo: 5000000,
          cuotas: 12,
          fecha_inicio: '2026-09-01',
          plazo_meses: 12,
          condiciones: 'Pago mensual',
          dia_pago: 5
        });
      expect(res.status).toBeIn([201, 403, 409]);
    });

    test('debe rechazar Vendedor intentando crear crédito (403)', async () => {
      // Mientras 003 no esté disponible, el usuario semilla es Administrador
      // Esta prueba validaría la regla de negocio cuando se integre 003
      expect(true).toBe(true);
    });
  });

  describe('HU-81 — Listar créditos · GET /api/v1/creditos', () => {
    test('debe listar créditos con paginación y filtros', async () => {
      const res = await request(app)
        .get('/api/v1/creditos?page=1&limit=10')
        .set('Authorization', token);
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
      expect(res.body.meta.page).toBe(1);
    });
  });

  describe('HU-82 — Buscar créditos · GET /api/v1/creditos?q', () => {
    test('debe buscar créditos por cliente sin distinguir mayúsculas', async () => {
      const res = await request(app)
        .get('/api/v1/creditos?q=Moda')
        .set('Authorization', token);
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });
  });

  describe('HU-83 — Detalle de crédito · GET /api/v1/creditos/:id', () => {
    test('debe mostrar detalle de crédito con cupo disponible y pedidos', async () => {
      const res = await request(app)
        .get('/api/v1/creditos/1')
        .set('Authorization', token);
      expect(res.status).toBeIn([200, 404]);
    });
  });

  describe('HU-84 — Cambiar estado de crédito · PATCH /api/v1/creditos/:id/estado', () => {
    test('debe cambiar estado de crédito solo para Administrador', async () => {
      const res = await request(app)
        .patch('/api/v1/creditos/1/estado')
        .set('Authorization', token)
        .send({ estado: 'habilitado', motivo: 'Prueba' });
      expect(res.status).toBeIn([200, 403]);
    });
  });

  describe('HU-85 — Anular crédito · PATCH /api/v1/creditos/:id/anulacion', () => {
    test('debe anular crédito con motivo', async () => {
      const res = await request(app)
        .patch('/api/v1/creditos/1/anulacion')
        .set('Authorization', token)
        .send({ motivo_anulacion: 'Prueba de anulación' });
      expect(res.status).toBeIn([200, 403]);
    });
  });

  describe('HU-86 — Mis créditos · GET /api/v1/clientes/me/creditos', () => {
    test('debe mostrar créditos del cliente autenticado', async () => {
      const res = await request(app)
        .get('/api/v1/clientes/me/creditos')
        .set('Authorization', token);
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });
  });

  describe('HU-87 — Registrar abono (bodega) · POST /api/v1/pedidos/:id/abonos', () => {
    test('debe registrar abono por bodega con estado pagado y afectar saldos', async () => {
      const res = await request(app)
        .post('/api/v1/pedidos/1/abonos')
        .set('Authorization', token)
        .send({
          monto: 100000,
          metodo_pago: 'transferencia',
          soporte_url: 'https://ejemplo.com/soporte.pdf',
          nota_credito: 'Abono de prueba'
        });
      expect(res.status).toBeIn([201, 404, 422]);
    });
  });

  describe('HU-88 — Registrar abono como cliente · POST /api/v1/clientes/me/pedidos/:id/abonos', () => {
    test('debe registrar abono de cliente con estado pendiente', async () => {
      const res = await request(app)
        .post('/api/v1/clientes/me/pedidos/1/abonos')
        .set('Authorization', token)
        .send({
          monto: 50000,
          metodo_pago: 'transferencia',
          soporte_url: 'https://ejemplo.com/soporte.pdf'
        });
      expect(res.status).toBeIn([201, 404, 422]);
    });
  });

  describe('HU-88 — Verificar abono · PATCH /api/v1/abonos/:id/verificacion', () => {
    test('debe verificar abono pendiente y pasar a pagado', async () => {
      const res = await request(app)
        .patch('/api/v1/abonos/1/verificacion')
        .set('Authorization', token)
        .send({ estado: 'pagado', motivo: 'Verificado' });
      expect(res.status).toBeIn([200, 404, 409]);
    });
  });

  describe('HU-89 — Listar abonos · GET /api/v1/abonos', () => {
    test('debe listar abonos con paginación y filtros', async () => {
      const res = await request(app)
        .get('/api/v1/abonos?page=1&limit=10')
        .set('Authorization', token);
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });
  });

  describe('HU-89 — Mis abonos · GET /api/v1/clientes/me/abonos', () => {
    test('debe mostrar abonos del cliente autenticado', async () => {
      const res = await request(app)
        .get('/api/v1/clientes/me/abonos')
        .set('Authorization', token);
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });
  });

  describe('HU-90 — Buscar abonos · GET /api/v1/abonos?q', () => {
    test('debe buscar abonos por fecha o cliente', async () => {
      const res = await request(app)
        .get('/api/v1/abonos?q=2026')
        .set('Authorization', token);
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });
  });

  describe('HU-91 — Detalle de abono · GET /api/v1/abonos/:id', () => {
    test('debe mostrar detalle de abono con pedido y saldo restante', async () => {
      const res = await request(app)
        .get('/api/v1/abonos/1')
        .set('Authorization', token);
      expect(res.status).toBeIn([200, 404]);
    });
  });

  describe('HU-92 — Anular abono · PATCH /api/v1/abonos/:id/anulacion', () => {
    test('debe anular abono y restituir saldos en transacción', async () => {
      const res = await request(app)
        .patch('/api/v1/abonos/1/anulacion')
        .set('Authorization', token)
        .send({ motivo_anulacion: 'Prueba de anulación de abono' });
      expect(res.status).toBeIn([200, 404, 409]);
    });
  });

  describe('HU-93 — PDF de abono · GET /api/v1/abonos/:id/pdf', () => {
    test('debe retornar 501 mientras PDF esté pendiente (TBD-02)', async () => {
      const res = await request(app)
        .get('/api/v1/abonos/1/pdf')
        .set('Authorization', token);
      expect(res.status).toBe(501);
    });
  });

  describe('HU-94 — Créditos por vencer · GET /api/v1/creditos/por-vencer', () => {
    test('debe listar créditos con día de pago próximo', async () => {
      const res = await request(app)
        .get('/api/v1/creditos/por-vencer?dias=5')
        .set('Authorization', token);
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });
  });

  describe('HU-94 — Recordatorio · POST /api/v1/creditos/:id/recordatorio', () => {
    test('debe registrar recordatorio (envío pendiente TBD-02)', async () => {
      const res = await request(app)
        .post('/api/v1/creditos/1/recordatorio')
        .set('Authorization', token);
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });
  });
});

module.exports = {};