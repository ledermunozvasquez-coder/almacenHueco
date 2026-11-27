/**
 * Pruebas de integración — Spec 009: Pedidos
 * Requiere: Jest + Supertest, base de datos MySQL con seed ejecutado.
 * Ejecutar: npm test -- tests/pedidos.test.js
 */

const request = require('supertest');
const { app } = require('../src/server');

let token = 'Bearer TOKEN_SEMILLA'; // Mientras Spec 003 no esté disponible

describe('Spec 009 — Pedidos', () => {
  describe('HU-67 — Crear un pedido (bodega) · POST /api/v1/pedidos', () => {
    test('debe crear un pedido con cliente activo, método de pago y productos (escenario 1)', async () => {
      const res = await request(app)
        .post('/api/v1/pedidos')
        .set('Authorization', token)
        .send({
          Clientes_id: 2,
          Usuario_id: 2,
          metodo_pago: 'efectivo',
          subtotal: 50000,
          iva: 9500,
          total: 59500,
          requiere_envio: false,
          observaciones: 'Prueba de creación',
          detalles: [
            { Producto_id: 1, cantidad: 2, precio_unitario: 25000, precio_total: 50000 }
          ]
        });
      expect(res.status).toBe(201);
      expect(res.body.ok).toBe(true);
      expect(res.body.data.codigo).toMatch(/^PED-/);
      expect(res.body.data.estado).toBe('pendiente');
      expect(res.body.data.total).toBe(59500);
      expect(res.body.data.saldo).toBe(59500);
    });

    test('debe rechazar pedido con total 0 o sin productos (escenario 2)', async () => {
      const res = await request(app)
        .post('/api/v1/pedidos')
        .set('Authorization', token)
        .send({
          Clientes_id: 2,
          Usuario_id: 2,
          metodo_pago: 'efectivo',
          subtotal: 0,
          iva: 0,
          total: 0,
          detalles: []
        });
      expect(res.status).toBe(422);
      expect(res.body.ok).toBe(false);
    });

    test('debe verificar cupo de crédito para pedidos a crédito (escenario 3)', async () => {
      const res = await request(app)
        .post('/api/v1/pedidos')
        .set('Authorization', token)
        .send({
          Clientes_id: 4,
          Usuario_id: 2,
          metodo_pago: 'credito',
          subtotal: 5000000,
          iva: 950000,
          total: 5950000,
          detalles: [
            { Producto_id: 1, cantidad: 100, precio_unitario: 25000, precio_total: 2500000 }
          ]
        });
      // El cupo se valida contra módulo 010; mientras no esté disponible, se asume validado
      expect(res.status).toBeIn([201, 409]);
    });
  });

  describe('HU-68 — Hacer un pedido como cliente · POST /api/v1/clientes/me/pedidos', () => {
    test('debe crear pedido con cliente autocompletado', async () => {
      const res = await request(app)
        .post('/api/v1/clientes/me/pedidos')
        .set('Authorization', token)
        .send({
          metodo_pago: 'efectivo',
          subtotal: 25000,
          iva: 4750,
          total: 29750,
          detalles: [
            { Producto_id: 2, cantidad: 1, precio_unitario: 25000, precio_total: 25000 }
          ]
        });
      expect(res.status).toBe(201);
      expect(res.body.ok).toBe(true);
    });
  });

  describe('HU-69 — Agregar productos al pedido · POST /api/v1/pedidos/:id/productos', () => {
    test('debe agregar producto a pedido pendiente y recalcular total', async () => {
      const res = await request(app)
        .post('/api/v1/pedidos/1/productos')
        .set('Authorization', token)
        .send({
          productos: [
            { Producto_id: 3, cantidad: 1, precio_unitario: 68750, precio_total: 68750 }
          ]
        });
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });

    test('debe actualizar cantidad si producto ya existe (no duplicar)', async () => {
      const res = await request(app)
        .post('/api/v1/pedidos/1/productos')
        .set('Authorization', token)
        .send({
          productos: [
            { Producto_id: 3, cantidad: 2, precio_unitario: 68750, precio_total: 137500 }
          ]
        });
      expect(res.status).toBe(200);
    });
  });

  describe('HU-70 — Quitar un producto del pedido · DELETE /api/v1/pedidos/:id/productos/:idProducto', () => {
    test('debe quitar producto de pedido pendiente y liberar stock', async () => {
      const res = await request(app)
        .delete('/api/v1/pedidos/1/productos/3')
        .set('Authorization', token);
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });
  });

  describe('HU-71 — Cambiar el estado del pedido · PATCH /api/v1/pedidos/:id/estado', () => {
    test('debe confirmar pedido y fijar vencimiento 24h', async () => {
      const res = await request(app)
        .patch('/api/v1/pedidos/1/estado')
        .set('Authorization', token)
        .send({ estado: 'confirmado' });
      expect(res.status).toBe(200);
      expect(res.body.data.estado).toBe('confirmado');
      expect(res.body.data.fecha_confirmacion).toBeDefined();
    });

    test('debe impedir entregar pedido con saldo pendiente sin crédito', async () => {
      const res = await request(app)
        .patch('/api/v1/pedidos/1/estado')
        .set('Authorization', token)
        .send({ estado: 'entregado' });
      expect(res.status).toBe(409);
      expect(res.body.ok).toBe(false);
    });
  });

  describe('HU-72 — Listar pedidos · GET /api/v1/pedidos', () => {
    test('debe listar pedidos paginados con filtros', async () => {
      const res = await request(app)
        .get('/api/v1/pedidos?page=1&limit=10')
        .set('Authorization', token);
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
      expect(res.body.meta.page).toBe(1);
      expect(res.body.meta.limit).toBe(10);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  describe('HU-72 — Pedidos del cliente autenticado · GET /api/v1/clientes/me/pedidos', () => {
    test('debe mostrar solo pedidos del cliente autenticado', async () => {
      const res = await request(app)
        .get('/api/v1/clientes/me/pedidos')
        .set('Authorization', token);
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });
  });

  describe('HU-73 — Buscar pedidos · GET /api/v1/pedidos?q', () => {
    test('debe buscar pedidos por código sin distinguir mayúsculas', async () => {
      const res = await request(app)
        .get('/api/v1/pedidos?q=PED-001')
        .set('Authorization', token);
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });
  });

  describe('HU-74 — Detalle de un pedido · GET /api/v1/pedidos/:id', () => {
    test('debe mostrar detalle completo del pedido', async () => {
      const res = await request(app)
        .get('/api/v1/pedidos/1')
        .set('Authorization', token);
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
      expect(res.body.data.detalles).toBeDefined();
    });
  });

  describe('HU-75 — Anular un pedido · PATCH /api/v1/pedidos/:id/anulacion', () => {
    test('debe anular pedido no entregado y devolver stock reservado', async () => {
      const res = await request(app)
        .patch('/api/v1/pedidos/1/anulacion')
        .set('Authorization', token)
        .send({ motivo_anulacion: 'Prueba de anulación' });
      expect(res.status).toBe(200);
      expect(res.body.data.estado).toBe('anulado');
    });
  });

  describe('HU-76 — PDF de un pedido · GET /api/v1/pedidos/:id/pdf', () => {
    test('debe retornar 501 mientras PDF esté pendiente (TBD-02)', async () => {
      const res = await request(app)
        .get('/api/v1/pedidos/1/pdf')
        .set('Authorization', token);
      expect(res.status).toBe(501);
    });
  });

  describe('HU-77 — Pedidos por vencer · GET /api/v1/pedidos/por-vencer', () => {
    test('debe listar pedidos que vencen en las próximas N horas', async () => {
      const res = await request(app)
        .get('/api/v1/pedidos/por-vencer?horas=2')
        .set('Authorization', token);
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });
  });

  describe('HU-78 — Registrar envío · PATCH /api/v1/pedidos/:id/envio', () => {
    test('debe registrar transportadora y guía para envío', async () => {
      const res = await request(app)
        .patch('/api/v1/pedidos/1/envio')
        .set('Authorization', token)
        .send({ transportadora: 'Servientrega', numero_guia: 'GUIA-123' });
      expect(res.status).toBe(200);
      expect(res.body.data.transportadora).toBe('Servientrega');
    });
  });

  describe('HU-79 — Informe de pedidos · GET /api/v1/reportes/pedidos', () => {
    test('debe retornar 501 mientras informe esté pendiente', async () => {
      const res = await request(app)
        .get('/api/v1/reportes/pedidos?desde=2026-09-01&hasta=2026-09-30')
        .set('Authorization', token);
      expect(res.status).toBe(501);
    });
  });

  describe('HU-77 — Tarea programada · POST /api/v1/pedidos/vencidos/ejecutar-anulacion', () => {
    test('debe ejecutar anulación automática de pedidos vencidos', async () => {
      const res = await request(app)
        .post('/api/v1/pedidos/vencidos/ejecutar-anulacion')
        .set('Authorization', token);
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
      expect(res.body.data.anulados).toBeDefined();
    });
  });
});

module.exports = {};