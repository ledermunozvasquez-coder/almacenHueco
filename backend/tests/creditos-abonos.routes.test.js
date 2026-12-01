const test = require('node:test');
const assert = require('node:assert/strict');
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret-for-unit-tests-32chars';

const express = require('express');
const jwt = require('jsonwebtoken');
const crearRutas = require('../src/routes/creditos-abonos.routes').crearRutasCreditosAbonos;
const manejarErrores = require('../src/middlewares/manejar-errores.middleware');

function filaCredito(id = 1) {
  return {
    id_credito: id,
    id_cliente: 2,
    cliente: 'Tienda Ropa Bella',
    documento_cliente: '890123456',
    tipo_cliente: 'Mayorista',
    cupo_maximo: '1250000',
    cuotas: 12,
    saldo_pendiente: '640000',
    estado_credito: 'Vigente',
    fecha_creacion: '2026-09-09',
    fecha_actualizacion: null,
    abonos: [],
  };
}

function filaAbono() {
  return {
    id_abono: 1,
    id_credito: 1,
    id_cliente: 2,
    cliente: 'Tienda Ropa Bella',
    documento_cliente: '890123456',
    monto: '500000',
    fecha: '2026-09-10 10:00:00',
    observaciones: 'Abono inicial',
    metodo_pago: 'Transferencia',
  };
}

function creditoValido() {
  return {
    id_cliente: 2,
    cupo_maximo: 5000000,
    dia_pago: 15,
    fecha_inicio: '2026-09-01',
    cuotas: 12,
    condiciones: 'Pago mensual',
  };
}

test('rutas de créditos y abonos validan, aplican roles y respetan límites del esquema', async (t) => {
  const repository = {
    async listarCreditos({ page, limit }) {
      return { data: [filaCredito()], meta: { page, limit, total: 1 } };
    },
    async obtenerCreditoPorId(id) { return id === 1 ? filaCredito() : null; },
    async listarAbonos({ page, limit }) {
      return { data: [filaAbono()], meta: { page, limit, total: 1 } };
    },
    async obtenerAbonoPorId(id) { return id === 1 ? filaAbono() : null; },
    async actualizarEstadoCredito() { return true; },
  };
  const rolesRepository = {
    async tieneRol(id, roles) {
      return roles.includes(id === 1 ? 'Administrador' : 'Vendedor');
    },
  };
  const app = express();
  app.use(express.json());
  app.use('/api/v1', crearRutas({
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

  assert.equal((await fetch(`${baseUrl}/creditos`)).status, 401);

  const listaAdmin = await fetch(`${baseUrl}/creditos?page=1&sort=fecha`, {
    headers: headers(admin),
  });
  assert.equal(listaAdmin.status, 200);
  assert.equal((await listaAdmin.json()).data[0].dia_pago, null);

  const listaVendedor = await fetch(`${baseUrl}/creditos`, {
    headers: headers(vendedor),
  });
  assert.equal(listaVendedor.status, 501);

  const detalle = await fetch(`${baseUrl}/creditos/1`, {
    headers: headers(admin),
  });
  assert.equal(detalle.status, 200);
  assert.equal((await detalle.json()).data.estado, 'Vigente');
  assert.equal((await fetch(`${baseUrl}/creditos/99`, {
    headers: headers(admin),
  })).status, 404);

  const vendedorCrea = await fetch(`${baseUrl}/creditos`, {
    method: 'POST',
    headers: headers(vendedor, true),
    body: JSON.stringify(creditoValido()),
  });
  assert.equal(vendedorCrea.status, 403);

  const creditoInvalido = await fetch(`${baseUrl}/creditos`, {
    method: 'POST',
    headers: headers(admin, true),
    body: JSON.stringify({ ...creditoValido(), dia_pago: 30 }),
  });
  assert.equal(creditoInvalido.status, 422);

  const creditoBloqueado = await fetch(`${baseUrl}/creditos`, {
    method: 'POST',
    headers: headers(admin, true),
    body: JSON.stringify(creditoValido()),
  });
  assert.equal(creditoBloqueado.status, 501);

  const finalizarConSaldo = await fetch(`${baseUrl}/creditos/1/estado`, {
    method: 'PATCH',
    headers: headers(admin, true),
    body: JSON.stringify({ estado: 'finalizado' }),
  });
  assert.equal(finalizarConSaldo.status, 409);

  const anulacionCredito = await fetch(`${baseUrl}/creditos/1/anulacion`, {
    method: 'PATCH',
    headers: headers(admin, true),
    body: JSON.stringify({ motivo: 'Saldo en mora', confirmar: true }),
  });
  assert.equal(anulacionCredito.status, 501);

  const porVencer = await fetch(`${baseUrl}/creditos/por-vencer?dias=5`, {
    headers: headers(admin),
  });
  assert.equal(porVencer.status, 501);

  const recordatorio = await fetch(`${baseUrl}/creditos/1/recordatorio`, {
    method: 'POST',
    headers: headers(admin),
  });
  assert.equal(recordatorio.status, 501);

  const listarAbonos = await fetch(`${baseUrl}/abonos?page=1`, {
    headers: headers(admin),
  });
  assert.equal(listarAbonos.status, 200);
  assert.equal((await listarAbonos.json()).data[0].id_pedido, null);

  const vendedorAbonos = await fetch(`${baseUrl}/abonos`, {
    headers: headers(vendedor),
  });
  assert.equal(vendedorAbonos.status, 501);

  const estadoNoDisponible = await fetch(`${baseUrl}/abonos?estado=pagado`, {
    headers: headers(admin),
  });
  assert.equal(estadoNoDisponible.status, 501);

  const detalleAbono = await fetch(`${baseUrl}/abonos/1`, {
    headers: headers(admin),
  });
  assert.equal(detalleAbono.status, 200);
  assert.equal((await fetch(`${baseUrl}/abonos/99`, {
    headers: headers(admin),
  })).status, 404);

  const abonoInvalido = await fetch(`${baseUrl}/pedidos/1/abonos`, {
    method: 'POST',
    headers: headers(admin, true),
    body: JSON.stringify({ metodo_pago: 'efectivo', monto: 0 }),
  });
  assert.equal(abonoInvalido.status, 422);

  const abonoBloqueado = await fetch(`${baseUrl}/pedidos/1/abonos`, {
    method: 'POST',
    headers: headers(admin, true),
    body: JSON.stringify({ metodo_pago: 'efectivo', monto: 100 }),
  });
  assert.equal(abonoBloqueado.status, 501);

  const verificacion = await fetch(`${baseUrl}/abonos/1/verificacion`, {
    method: 'PATCH',
    headers: headers(admin, true),
    body: JSON.stringify({ accion: 'aprobar' }),
  });
  assert.equal(verificacion.status, 501);

  const anulacionAbono = await fetch(`${baseUrl}/abonos/1/anulacion`, {
    method: 'PATCH',
    headers: headers(admin, true),
    body: JSON.stringify({ motivo: 'Pago duplicado', confirmar: true }),
  });
  assert.equal(anulacionAbono.status, 501);

  const pdfAbono = await fetch(`${baseUrl}/abonos/1/pdf`, {
    headers: headers(admin),
  });
  assert.equal(pdfAbono.status, 501);

  const abonoPropio = await fetch(`${baseUrl}/clientes/me/pedidos/1/abonos`, {
    method: 'POST',
    headers: headers(vendedor, true),
    body: JSON.stringify({ metodo_pago: 'transferencia', monto: 100 }),
  });
  assert.equal(abonoPropio.status, 501);

  const misCreditos = await fetch(`${baseUrl}/clientes/me/creditos`, {
    headers: headers(vendedor),
  });
  assert.equal(misCreditos.status, 501);

  const misAbonos = await fetch(`${baseUrl}/clientes/me/abonos`, {
    headers: headers(vendedor),
  });
  assert.equal(misAbonos.status, 501);
});
