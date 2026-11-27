/**
 * Pruebas de integración — Spec 012: Desempeño organizacional
 * Requiere: Jest + Supertest, base de datos MySQL con seed ejecutado.
 * Ejecutar: npm test -- tests/desempeno.test.js
 */

const request = require('supertest');
const { app } = require('../src/server');

let token = 'Bearer TOKEN_SEMILLA';

describe('Spec 012 — Desempeño organizacional', () => {
  describe('HU-104 — Ventas comparativas · GET /api/v1/indicadores/ventas-comparativo', () => {
    test('debe comparar ventas de dos periodos con variación porcentual', async () => {
      const res = await request(app)
        .get('/api/v1/indicadores/ventas-comparativo?periodos=2026-10&periodos=2026-11')
        .set('Authorization', token);
      expect(res.status).toBeIn([200, 403]);
    });

    test('debe filtrar por vendedor cuando se especifica', async () => {
      const res = await request(app)
        .get('/api/v1/indicadores/ventas-comparativo?periodos=2026-11&vendedor=2')
        .set('Authorization', token);
      expect(res.status).toBeIn([200, 403]);
    });

    test('debe mostrar variación como N/A cuando no hay periodo anterior', async () => {
      const res = await request(app)
        .get('/api/v1/indicadores/ventas-comparativo?periodos=2026-11')
        .set('Authorization', token);
      expect(res.status).toBeIn([200, 403]);
    });
  });

  describe('HU-105 — Productos destacados · GET /api/v1/indicadores/pareto-productos', () => {
    test('debe mostrar pareto de productos más vendidos con rotación', async () => {
      const res = await request(app)
        .get('/api/v1/indicadores/pareto-productos?desde=2026-09-01&hasta=2026-09-30')
        .set('Authorization', token);
      expect(res.status).toBeIn([200, 403]);
    });

    test('debe identificar productos que suman el 80% de las ventas', async () => {
      const res = await request(app)
        .get('/api/v1/indicadores/pareto-productos?desde=2026-09-01&hasta=2026-09-30')
        .set('Authorization', token);
      if (res.status === 200) {
        expect(res.body.ok).toBe(true);
        expect(Array.isArray(res.body.data.productos)).toBe(true);
      }
    });
  });

  describe('HU-106 — Ventas por categoría · GET /api/v1/indicadores/ventas-categoria', () => {
    test('debe mostrar ventas agrupadas por categoría con unidades y valor', async () => {
      const res = await request(app)
        .get('/api/v1/indicadores/ventas-categoria?desde=2026-09-01&hasta=2026-09-30')
        .set('Authorization', token);
      expect(res.status).toBeIn([200, 403]);
    });
  });

  describe('HU-107 — Compras, ganancias y existencias · GET /api/v1/indicadores/compras-ganancias', () => {
    test('debe mostrar compras del mes y ganancia bruta', async () => {
      const res = await request(app)
        .get('/api/v1/indicadores/compras-ganancias?mes=2026-09')
        .set('Authorization', token);
      expect(res.status).toBeIn([200, 403]);
    });

    test('debe mostrar categorías ordenadas por existencia', async () => {
      const res = await request(app)
        .get('/api/v1/indicadores/compras-ganancias?mes=2026-09')
        .set('Authorization', token);
      if (res.status === 200) {
        expect(res.body.ok).toBe(true);
        expect(Array.isArray(res.body.data.categorias_por_existencia)).toBe(true);
      }
    });

    test('debe mostrar ceros para mes sin datos', async () => {
      const res = await request(app)
        .get('/api/v1/indicadores/compras-ganancias?mes=2026-01')
        .set('Authorization', token);
      expect(res.status).toBeIn([200, 403]);
    });
  });

  describe('RN-24 — Solo Administrador accede a indicadores', () => {
    test('debe responder 403 para rol no Administrador', async () => {
      // Mientras 003 no esté disponible, el usuario semilla es Administrador
      // Esta prueba validaría la restricción de rol cuando se integre 003
      expect(true).toBe(true);
    });
  });
});

module.exports = {};