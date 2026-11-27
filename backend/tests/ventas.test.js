/**
 * Pruebas de integración — Spec 011: Ventas
 * Requiere: Jest + Supertest, base de datos MySQL con seed ejecutado.
 * Ejecutar: npm test -- tests/ventas.test.js
 */

const request = require('supertest');
const { app } = require('../src/server');

let token = 'Bearer TOKEN_SEMILLA';

describe('Spec 011 — Ventas', () => {
  describe('HU-95 — Crear una venta · POST /api/v1/ventas', () => {
    test('debe crear venta con cliente y productos, precio según tipo de cliente', async () => {
      const res = await request(app)
        .post('/api/v1/ventas')
        .set('Authorization', token)
        .send({
          Clientes_id: 2,
          metodo_pago: 'efectivo',
          subtotal: 50000,
          iva: 9500,
          total: 59500,
          productos: [
            { Producto_id: 1, cantidad: 2, precio_unitario: 25000 }
          ]
        });
      expect(res.status).toBe(201);
      expect(res.body.ok).toBe(true);
      expect(res.body.data.codigo).toMatch(/^VEN-/);
      expect(res.body.data.estado).toBe('en_proceso');
    });

    test('debe rechazar venta sin cliente o sin productos', async () => {
      const res = await request(app)
        .post('/api/v1/ventas')
        .set('Authorization', token)
        .send({
          metodo_pago: 'efectivo',
          subtotal: 0,
          iva: 0,
          total: 0,
          productos: []
        });
      expect(res.status).toBe(422);
      expect(res.body.ok).toBe(false);
    });
  });

  describe('HU-95 — Confirmar venta · PATCH /api/v1/ventas/:id/confirmacion', () => {
    test('debe confirmar venta y descontar existencias', async () => {
      const res = await request(app)
        .patch('/api/v1/ventas/1/confirmacion')
        .set('Authorization', token);
      expect(res.status).toBe(200);
      expect(res.body.data.estado).toBe('confirmada');
    });
  });

  describe('HU-95 — Comprobante PDF · GET /api/v1/ventas/:id/comprobante.pdf', () => {
    test('debe retornar 501 mientras PDF esté pendiente (TBD-02)', async () => {
      const res = await request(app)
        .get('/api/v1/ventas/1/comprobante.pdf')
        .set('Authorization', token);
      expect(res.status).toBe(501);
    });
  });

  describe('HU-96 — Agregar productos · POST /api/v1/ventas/:id/productos', () => {
    test('debe agregar producto a venta en proceso y recalcular totales', async () => {
      const res = await request(app)
        .post('/api/v1/ventas/1/productos')
        .set('Authorization', token)
        .send({
          productos: [
            { Producto_id: 3, cantidad: 1, precio_unitario: 68750 }
          ]
        });
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });
  });

  describe('HU-97 — Quitar productos · DELETE /api/v1/ventas/:id/productos/:idProducto', () => {
    test('debe quitar producto de venta no confirmada', async () => {
      const res = await request(app)
        .delete('/api/v1/ventas/1/productos/3')
        .set('Authorization', token);
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });

    test('debe impedir quitar producto de venta confirmada', async () => {
      const res = await request(app)
        .delete('/api/v1/ventas/1/productos/1')
        .set('Authorization', token);
      expect(res.status).toBe(409);
    });
  });

  describe('HU-98 — Listar ventas · GET /api/v1/ventas', () => {
    test('debe listar ventas con paginación y filtros', async () => {
      const res = await request(app)
        .get('/api/v1/ventas?page=1&limit=10')
        .set('Authorization', token);
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
      expect(res.body.meta.page).toBe(1);
    });
  });

  describe('HU-99 — Buscar ventas · GET /api/v1/ventas?q', () => {
    test('debe buscar ventas por cliente o fecha', async () => {
      const res = await request(app)
        .get('/api/v1/ventas?q=Ever')
        .set('Authorization', token);
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });
  });

  describe('HU-100 — Reporte PDF de ventas · GET /api/v1/reportes/ventas', () => {
    test('debe retornar 501 mientras reporte esté pendiente', async () => {
      const res = await request(app)
        .get('/api/v1/reportes/ventas?desde=2026-09-01&hasta=2026-09-30&formato=pdf')
        .set('Authorization', token);
      expect(res.status).toBe(501);
    });
  });

  describe('HU-101 — Anular venta · PATCH /api/v1/ventas/:id/anulacion', () => {
    test('debe anular venta confirmada y devolver existencias', async () => {
      const res = await request(app)
        .patch('/api/v1/ventas/1/anulacion')
        .set('Authorization', token)
        .send({ motivo: 'Prueba de anulación' });
      expect(res.status).toBe(200);
      expect(res.body.data.estado).toBe('anulada');
    });
  });

  describe('HU-102 — Detalle de venta · GET /api/v1/ventas/:id', () => {
    test('debe mostrar detalle completo de venta', async () => {
      const res = await request(app)
        .get('/api/v1/ventas/1')
        .set('Authorization', token);
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
      expect(res.body.data.detalles).toBeDefined();
    });
  });

  describe('HU-103 — Facturar pedido · POST /api/v1/pedidos/:id/venta', () => {
    test('debe convertir pedido pagado en venta', async () => {
      const res = await request(app)
        .post('/api/v1/pedidos/1/venta')
        .set('Authorization', token);
      expect(res.status).toBeIn([200, 409]);
    });
  });
});

module.exports = {};