const test = require('node:test');
const assert = require('node:assert/strict');
const { crearServicioClientes } = require('../src/services/clientes.service');

function filaCliente(id = 1) {
  return {
    id_cliente: id,
    tipo_documento: 'Cédula',
    documento: '1234567890',
    primer_nombre: 'Ana',
    segundo_nombre: null,
    primer_apellido: 'Pérez',
    segundo_apellido: null,
    telefono: '3001234567',
    correo: 'ana@example.test',
    fecha_creacion: '2026-09-01',
    fecha_actualizacion: null,
    estado_cliente: 1,
    tipo_cliente: 'Al Detal',
    porcentaje_tipo_cliente: '25.00',
    creditos: [],
    ultimos_pedidos: [],
  };
}

test('listar normaliza filtros', async () => {
  let filtros;
  const servicio = crearServicioClientes({
    async listar(valor) {
      filtros = valor;
      return { data: [filaCliente()], meta: { page: 1, limit: 10, total: 1 } };
    },
  });
  const resultado = await servicio.listar({
    q: ' Ana ',
    tipo: 'detal',
    estado: 'activo',
  });

  assert.deepEqual(filtros, {
    page: 1,
    limit: 10,
    q: 'Ana',
    tipo: 'detal',
    estado: 'activo',
  });
  assert.equal(resultado.data[0].nombre_registrado, 'Ana Pérez');
  assert.equal(resultado.meta.total, 1);
});

test('obtener devuelve créditos/pedidos y 404 para id inexistente', async () => {
  const servicio = crearServicioClientes({
    async obtenerPorId(id) {
      return id === 1 ? {
        ...filaCliente(),
        creditos: [{
          id_credito: 2,
          cupo_maximo: '500000',
          cuotas: 4,
          saldo_pendiente: '125000',
          estado_credito: 'Vigente',
          fecha_creacion: '2026-09-02',
        }],
        ultimos_pedidos: [{
          id_pedido: 3,
          codigo: 'PED-003',
          fecha_pedido: '2026-09-03',
          estado: 'pendiente',
          fecha_vencimiento: null,
          cantidad_detalles: '2',
        }],
      } : null;
    },
  });
  const resultado = await servicio.obtener(1);

  assert.equal(resultado.data.creditos[0].saldo_pendiente, 125000);
  assert.equal(resultado.data.ultimos_pedidos[0].cantidad_detalles, 2);
  await assert.rejects(servicio.obtener(99), {
    statusCode: 404,
    code: 'CLIENTE_NO_ENCONTRADO',
  });
});

test('crear valida duplicados, mayorista y vendedor; persiste el consentimiento', async () => {
  let datosCreados;
  const base = {
    async existeDocumento() { return false; },
    async obtenerTipoCliente(tipo) { return { id: tipo === 'mayorista' ? 1 : 2 }; },
    async existeVendedor(id) { return id === 2; },
    async crear(datos) { datosCreados = datos; return 7; },
    async obtenerPorId(id) { return { ...filaCliente(id), direccion: 'Calle 1', ciudad: 'Medellín', acepta_tratamiento_datos: 1 }; },
  };
  const valido = {
    tipo_cliente: 'detal', nombre_contacto: 'Ana', apellido: 'Pérez', tipo_documento: 'CC',
    numero_documento: '1234567', telefono: '3001234567', direccion: 'Calle 1', ciudad: 'Medellín',
    acepta_tratamiento_datos: true,
  };

  const creado = await crearServicioClientes(base).crear(valido);
  assert.equal(creado.id_cliente, 7);
  assert.equal(creado.acepta_tratamiento_datos, true);
  assert.equal(datosCreados.id_tipo_cliente, 2);
  assert.equal(datosCreados.documento, '1234567');

  await assert.rejects(
    crearServicioClientes({ ...base, async existeDocumento() { return true; } }).crear(valido),
    { statusCode: 409, code: 'DOCUMENTO_CLIENTE_DUPLICADO' }
  );
  await assert.rejects(
    crearServicioClientes(base).crear({ ...valido, tipo_cliente: 'mayorista' }),
    { statusCode: 422, code: 'MAYORISTA_SIN_RAZON_SOCIAL' }
  );
  await assert.rejects(
    crearServicioClientes(base).crear({ ...valido, id_vendedor_asignado: 9 }),
    { statusCode: 422, code: 'VENDEDOR_NO_VALIDO' }
  );
});

test('actualizar mapea campos de contacto, dirección y ciudad', async () => {
  let cambios;
  const servicio = crearServicioClientes({
    async obtenerPorId() { return filaCliente(); },
    async actualizar(id, datos) {
      cambios = { id, datos };
      return true;
    },
    async existeDocumento() { return false; },
  });
  const resultado = await servicio.actualizar(1, {
    telefono: '3009998888',
    nombre_registrado: 'Ana María',
    direccion: 'Calle 1',
  });

  assert.deepEqual(resultado, { id_cliente: 1, actualizado: true });
  assert.deepEqual(cambios, {
    id: 1,
    datos: { telefono: '3009998888', primer_nombre: 'Ana María', direccion: 'Calle 1' },
  });
  await assert.rejects(servicio.actualizar(1, { acepta_tratamiento_datos: false }), {
    statusCode: 422,
    code: 'AUTORIZACION_OBLIGATORIA',
  });
});

test('eliminación lógica impide clientes con pedidos', async () => {
  let actualizado = false;
  const servicio = crearServicioClientes({
    async obtenerPorId() { return filaCliente(); },
    async contarPedidos() { return 0; },
    async actualizar(id, cambios) {
      actualizado = cambios.estado_cliente === 0;
      return true;
    },
  });
  assert.deepEqual(await servicio.eliminar(1), {
    id_cliente: 1,
    eliminado_logicamente: true,
  });
  assert.equal(actualizado, true);

  const conPedidos = crearServicioClientes({
    async obtenerPorId() { return filaCliente(); },
    async contarPedidos() { return 2; },
  });
  await assert.rejects(conPedidos.eliminar(1), {
    statusCode: 409,
    code: 'CLIENTE_CON_PEDIDOS',
  });
});

test('cambio de estado exige confirmación para pedidos abiertos', async () => {
  let estadoGuardado;
  const servicio = crearServicioClientes({
    async obtenerPorId() { return filaCliente(); },
    async contarPedidosPendientes() { return 2; },
    async actualizar(id, cambios) {
      estadoGuardado = cambios.estado_cliente;
      return true;
    },
  });

  await assert.rejects(servicio.cambiarEstado(1, 'inactivo'), {
    statusCode: 409,
    code: 'CLIENTE_CON_PEDIDOS_PENDIENTES',
  });
  const cambio = await servicio.cambiarEstado(1, 'inactivo', true);
  assert.equal(estadoGuardado, 0);
  assert.equal(cambio.pedidos_pendientes_confirmados, 2);
});
