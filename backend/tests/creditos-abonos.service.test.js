const test = require('node:test');
const assert = require('node:assert/strict');
const { crearServicioCreditosAbonos } = require('../src/services/creditos-abonos.service');

function filaCredito(id = 1, saldo = '500') {
  return {
    id_credito: id,
    id_cliente: 2,
    cliente: 'Tienda Ropa Bella',
    documento_cliente: '890123456',
    tipo_cliente: 'Mayorista',
    cupo_maximo: '1250',
    cuotas: 12,
    saldo_pendiente: saldo,
    estado_credito: 'Vigente',
    fecha_creacion: '2026-09-09',
    fecha_actualizacion: null,
    abonos: [],
  };
}

function filaAbono(id = 1) {
  return {
    id_abono: id,
    id_credito: 1,
    id_cliente: 2,
    cliente: 'Tienda Ropa Bella',
    documento_cliente: '890123456',
    monto: '200',
    fecha: '2026-09-10 10:00:00',
    observaciones: 'Abono inicial',
    metodo_pago: 'Transferencia',
  };
}

test('listarCreditos normaliza filtros y comunica datos faltantes', async () => {
  let filtros;
  const servicio = crearServicioCreditosAbonos({
    async listarCreditos(valor) {
      filtros = valor;
      return { data: [filaCredito()], meta: { page: 1, limit: 10, total: 1 } };
    },
  });
  const resultado = await servicio.listarCreditos({
    q: ' Tienda ',
    sort: 'valor',
    order: 'asc',
  });

  assert.deepEqual(filtros, {
    page: 1,
    limit: 10,
    q: 'Tienda',
    estado: undefined,
    sort: 'valor',
    order: 'asc',
  });
  assert.equal(resultado.data[0].saldo_pendiente, 500);
  assert.equal(resultado.data[0].dia_pago, null);
  assert.ok(resultado.meta.campos_no_disponibles.includes('Credito.dia_pago'));
});

test('obtenerCredito devuelve abonos y 404 para inexistente', async () => {
  const servicio = crearServicioCreditosAbonos({
    async obtenerCreditoPorId(id) { return id === 1 ? filaCredito() : null; },
  });
  assert.equal((await servicio.obtenerCredito(1)).data.id_credito, 1);
  await assert.rejects(servicio.obtenerCredito(99), {
    statusCode: 404,
    code: 'CREDITO_NO_ENCONTRADO',
  });
});

test('solo finaliza crédito sin saldo y permite editar el estado físico', async () => {
  let estadoGuardado;
  const servicio = crearServicioCreditosAbonos({
    async obtenerCreditoPorId(id) {
      return id === 1 ? filaCredito(1, '500') : filaCredito(2, '0');
    },
    async actualizarEstadoCredito(id, estado) {
      estadoGuardado = { id, estado };
      return true;
    },
  });

  await assert.rejects(servicio.cambiarEstadoCredito(1, 'finalizado'), {
    statusCode: 409,
    code: 'CREDITO_CON_SALDO',
  });
  assert.deepEqual(
    await servicio.cambiarEstadoCredito(2, 'finalizado'),
    { id_credito: 2, estado: 'finalizado' }
  );
  assert.deepEqual(estadoGuardado, { id: 2, estado: 'finalizado' });
});

test('listarAbonos normaliza datos físicos y bloquea filtros por estado ausente', async () => {
  const servicio = crearServicioCreditosAbonos({
    async listarAbonos({ page, limit }) {
      return { data: [filaAbono()], meta: { page, limit, total: 1 } };
    },
  });
  const resultado = await servicio.listarAbonos({});
  assert.equal(resultado.data[0].monto, 200);
  assert.equal(resultado.data[0].estado, null);
  assert.equal(resultado.meta.total, 1);
  await assert.rejects(servicio.listarAbonos({ estado: 'pagado' }), {
    statusCode: 501,
    code: 'ESQUEMA_CREDITOS_ABONOS_PENDIENTE',
  });
});

test('obtenerAbono devuelve datos físicos y 404 para inexistente', async () => {
  const servicio = crearServicioCreditosAbonos({
    async obtenerAbonoPorId(id) { return id === 1 ? filaAbono() : null; },
  });
  assert.equal((await servicio.obtenerAbono(1)).data.metodo_pago, 'Transferencia');
  await assert.rejects(servicio.obtenerAbono(99), {
    statusCode: 404,
    code: 'ABONO_NO_ENCONTRADO',
  });
});

test('operaciones de cartera sin columnas quedan bloqueadas con 501', async () => {
  const servicio = crearServicioCreditosAbonos({});
  for (const metodo of [
    'crearCredito',
    'anularCredito',
    'listarCreditosPropios',
    'registrarAbono',
    'registrarAbonoPropio',
    'verificarAbono',
    'listarAbonosPropios',
    'anularAbono',
    'generarPdfAbono',
    'listarCreditosPorVencer',
    'enviarRecordatorio',
  ]) {
    await assert.rejects(servicio[metodo](), {
      statusCode: 501,
      code: 'ESQUEMA_CREDITOS_ABONOS_PENDIENTE',
    });
  }
});
