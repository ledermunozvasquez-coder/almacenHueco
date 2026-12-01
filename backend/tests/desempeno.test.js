/**
 * Pruebas HTTP del router de desempeño con repositorio mockeado.
 * No requiere ni afirma conexión de integración con MySQL.
 */

process.env.JWT_SECRET = process.env.JWT_SECRET || 'desempeno-test-secret';

jest.mock('../src/modules/desempeno/indicadores.repository', () => ({
  obtenerVentasComparativo: jest.fn().mockResolvedValue([]),
  obtenerParetoProductos: jest.fn().mockResolvedValue({
    totalGeneral: 0,
    productos: [],
  }),
  obtenerVentasPorCategoria: jest.fn().mockResolvedValue([]),
  obtenerComprasGanancias: jest.fn().mockResolvedValue({
    mes: '2026-09',
    ventas_mes: 0,
    compras_mes: 0,
    costo_vendido_mes: 0,
    ganancia_bruta_mes: 0,
    comparativa_3_meses: [],
    categorias_por_existencia: [],
  }),
}));

const express = require('express');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const indicadoresRouter = require('../src/modules/desempeno/indicadores.routes');
const { errorHandler } = require('../src/middlewares/errorHandler');

const app = express();
app.use(indicadoresRouter);
app.use(errorHandler);

function tokenPara(rol, permisos) {
  return jwt.sign({ id: 1, rol, permisos }, process.env.JWT_SECRET);
}

describe('Router Spec 012 — control de acceso y validación', () => {
  const url = '/indicadores/ventas-comparativo?periodos=2026-09&periodos=2026-10';

  test('permite al Administrador autorizado y conserva el sobre estándar', async () => {
    const res = await request(app)
      .get(url)
      .set('Authorization', `Bearer ${tokenPara('Administrador', ['indicadores_ver'])}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      ok: true,
      data: { periodos: expect.any(Array) },
      meta: null,
      error: null,
    });
  });

  test('deniega a otros roles aunque tengan permiso de ruta', async () => {
    const res = await request(app)
      .get(url)
      .set('Authorization', `Bearer ${tokenPara('Vendedor', ['indicadores_ver'])}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCESS_DENIED');
    expect(res.body).toMatchObject({ ok: false, data: null, meta: null });
  });

  test('rechaza token ausente y parámetros inválidos', async () => {
    const sinToken = await request(app).get(url);
    expect(sinToken.status).toBe(401);

    const mesInvalido = await request(app)
      .get('/indicadores/ventas-comparativo?periodos=2026-13&periodos=2026-10')
      .set('Authorization', `Bearer ${tokenPara('Administrador', ['indicadores_ver'])}`);
    expect(mesInvalido.status).toBe(422);
    expect(mesInvalido.body.error.code).toBe('VALIDATION_ERROR');
  });
});
