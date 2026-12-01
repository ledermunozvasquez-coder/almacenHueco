const test = require('node:test');
const assert = require('node:assert/strict');
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret-for-unit-tests-32chars';

const express = require('express');
const jwt = require('jsonwebtoken');
const crearRutasPedidos = require('../src/routes/pedidos.routes').crearRutasPedidos;
const manejarErrores = require('../src/middlewares/manejar-errores.middleware');

function filaPedido() {
  return {
    id_pedido: 1,
    codigo: 'PED-001',
    id_cliente: 2,
    cliente: 'Ever Julio',
    documento_cliente: '1001234567',
    id_vendedor: 1,
    vendedor: 'Clara El Hueco',
    fecha_pedido: '2026-09-12',
    fecha_registro: '2026-09-12',
    fecha_vencimiento: null,
    estado: 'pendiente',
    observaciones: 'Camisetas',
    total_calculado: '50000.00',
    detalles: [],
  };
}

function pedidoValido() {
  return {
    id_cliente: 2,
    metodo_pago: 'efectivo',
    productos: [{ id_producto: 1, cantidad: 2 }],
  };
}

test('rutas de pedidos consultan datos físicos, validan y bloquean escritura no soportada', async (t) => {
  const repository = {
    async listar({ page, limit }) {
      return { data: [filaPedido()], meta: { page, limit, total: 1 } };
    },
    async obtenerPorId(id) { return id === 1 ? filaPedido() : null; },
  };
  const rolesRepository = {
    async tieneRol(id, roles) {
      return [1, 2].includes(id)
        && roles.includes(id === 1 ? 'Administrador' : 'Vendedor');
    },
  };
  const app = express();
  app.use(express.json());
  app.use('/api/v1', crearRutasPedidos({
    repository,
    rolesRepository,
    jwtSecret: process.env.JWT_SECRET,
  }));
  app.use(manejarErrores);

  const server = app.listen(0);
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
    server.closeAllConnections();
  }));
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;
  const admin = jwt.sign({ sub: '1' }, process.env.JWT_SECRET);
  const vendedor = jwt.sign({ sub: '2' }, process.env.JWT_SECRET);
  const headers = (token, json = false) => ({
    Authorization: `Bearer ${token}`,
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  });

  assert.equal((await fetch(`${baseUrl}/pedidos`)).status, 401);

  const lista = await fetch(`${baseUrl}/pedidos?page=1&estado=pendiente`, {
    headers: headers(vendedor),
  });
  assert.equal(lista.status, 200);
  const listaJson = await lista.json();
  assert.equal(listaJson.data[0].total, 50000);
  assert.equal(listaJson.data[0].saldo, null);

  const detalle = await fetch(`${baseUrl}/pedidos/1`, {
    headers: headers(vendedor),
  });
  assert.equal(detalle.status, 200);
  assert.equal((await detalle.json()).data.codigo, 'PED-001');
  assert.equal((await fetch(`${baseUrl}/pedidos/99`, {
    headers: headers(vendedor),
  })).status, 404);

  const pedidoInvalido = await fetch(`${baseUrl}/pedidos`, {
    method: 'POST',
    headers: headers(vendedor, true),
    body: JSON.stringify({
      ...pedidoValido(),
      productos: [{ id_producto: 1, cantidad: 0 }],
    }),
  });
  assert.equal(pedidoInvalido.status, 422);

  const crearBloqueado = await fetch(`${baseUrl}/pedidos`, {
    method: 'POST',
    headers: headers(vendedor, true),
    body: JSON.stringify(pedidoValido()),
  });
  assert.equal(crearBloqueado.status, 501);

  const clientePropio = await fetch(`${baseUrl}/clientes/me/pedidos`, {
    headers: headers(vendedor),
  });
  assert.equal(clientePropio.status, 501);

  const listarPorVencer = await fetch(`${baseUrl}/pedidos/por-vencer?horas=2`, {
    headers: headers(admin),
  });
  assert.equal(listarPorVencer.status, 501);

  const filtroInvalido = await fetch(`${baseUrl}/pedidos/por-vencer?horas=0`, {
    headers: headers(admin),
  });
  assert.equal(filtroInvalido.status, 422);

  const cambioEstado = await fetch(`${baseUrl}/pedidos/1/estado`, {
    method: 'PATCH',
    headers: headers(admin, true),
    body: JSON.stringify({ estado: 'confirmado' }),
  });
  assert.equal(cambioEstado.status, 501);

  const reporte = await fetch(
    `${baseUrl}/reportes/pedidos?desde=2026-09-01&hasta=2026-09-30&formato=pdf`,
    { headers: headers(admin) }
  );
  assert.equal(reporte.status, 501);
});
