const test = require('node:test');
const assert = require('node:assert/strict');
const { crearServicioProveedores } = require('../src/services/proveedores.service');

function proveedorFila(id = 1) {
  return {
    id_proveedor: id,
    tipo_documento: 'NIT',
    documento: `80000000${id}`,
    primer_nombre: 'Textiles del Sur',
    nit: `80000000${id}`,
    telefono: '6041234567',
    correo: 'ventas@example.test',
    fecha_creacion: '2026-09-01',
    fecha_actualizacion: null,
    ultimas_compras: [],
  };
}

test('listar aplica filtro de estado y búsqueda', async () => {
  let filtros;
  const servicio = crearServicioProveedores({
    async listar(valor) {
      filtros = valor;
      return { data: [{ ...proveedorFila(), estado: 1 }], meta: { page: 1, limit: 10, total: 1 } };
    },
  });
  const resultado = await servicio.listar({ q: ' Textiles ', estado: 'activo' });

  assert.deepEqual(filtros, { estado: 1, page: 1, limit: 10, q: 'Textiles' });
  assert.equal(resultado.data[0].nombre_registrado, 'Textiles del Sur');
  assert.equal(resultado.data[0].estado, 'activo');
  await servicio.listar({});
  assert.equal(filtros.estado, undefined);
});

test('detalle modela compras y devuelve 404 cuando no existe', async () => {
  const servicio = crearServicioProveedores({
    async obtenerPorId(id) {
      return id === 1
        ? { ...proveedorFila(), ultimas_compras: [{ id_compra: 3, total: '100' }] }
        : null;
    },
  });
  const resultado = await servicio.obtener(1);
  assert.equal(resultado.data.ultimas_compras[0].total, 100);
  await assert.rejects(servicio.obtener(99), {
    statusCode: 404,
    code: 'PROVEEDOR_NO_ENCONTRADO',
  });
});

test('crear rechaza NIT duplicado y registra un proveedor activo', async () => {
  const duplicado = crearServicioProveedores({
    async existeNit() { return true; },
    async existeDocumento() { return false; },
  });
  await assert.rejects(duplicado.crear({ nit: '812345678' }), {
    statusCode: 409,
    code: 'NIT_DUPLICADO',
  });

  let datosCreados;
  const servicio = crearServicioProveedores({
    async existeNit() { return false; },
    async existeDocumento() { return false; },
    async crear(datos) { datosCreados = datos; return 5; },
    async obtenerPorId(id) { return { ...proveedorFila(id), razon_social: 'Textiles SAS', estado: 1 }; },
  });
  const creado = await servicio.crear({ nit: ' 900123 ', razon_social: 'Textiles SAS' });
  assert.equal(datosCreados.nit, '900123');
  assert.equal(creado.id_proveedor, 5);
  assert.equal(creado.estado, 'activo');
});

test('edición impide cambiar NIT con compras y bloquea proveedores inactivos', async () => {
  let cambios;
  const repository = {
    async obtenerPorId(id) {
      if (id === 1) return { ...proveedorFila(), estado: 1 };
      if (id === 2) return { ...proveedorFila(2), estado: 0 };
      return null;
    },
    async contarCompras() { return 2; },
    async existeNit() { return false; },
    async existeDocumento() { return false; },
    async actualizar(id, datos) { cambios = datos; return true; },
  };
  const servicio = crearServicioProveedores(repository);

  await assert.rejects(servicio.actualizar(1, { nit: '999999999' }), {
    statusCode: 409,
    code: 'NIT_PROVEEDOR_CON_COMPRAS',
  });
  const actualizado = await servicio.actualizar(1, { telefono: '3001234567' });
  assert.deepEqual(cambios, { telefono: '3001234567' });
  assert.equal(actualizado.id_proveedor, 1);
  await assert.rejects(servicio.actualizar(2, { telefono: '3001234567' }), {
    statusCode: 409,
    code: 'PROVEEDOR_INACTIVO',
  });
  await assert.rejects(servicio.actualizar(99, { telefono: '3001234567' }), {
    statusCode: 404,
    code: 'PROVEEDOR_NO_ENCONTRADO',
  });
});

test('cambiarEstado actualiza la columna estado', async () => {
  let cambios;
  const servicio = crearServicioProveedores({
    async obtenerPorId(id) { return id === 1 ? proveedorFila() : null; },
    async actualizar(id, datos) { cambios = datos; return true; },
  });
  assert.deepEqual(await servicio.cambiarEstado(1, 'inactivo'), { id_proveedor: 1, estado: 'inactivo' });
  assert.deepEqual(cambios, { estado: 0 });
  await assert.rejects(servicio.cambiarEstado(99, 'inactivo'), {
    statusCode: 404,
    code: 'PROVEEDOR_NO_ENCONTRADO',
  });
});

test('eliminación bloquea compras y permite eliminar sin compras', async () => {
  let eliminado = false;
  const servicio = crearServicioProveedores({
    async obtenerPorId(id) { return proveedorFila(id); },
    async contarCompras(id) { return id === 1 ? 2 : 0; },
    async eliminar() { eliminado = true; return true; },
  });

  await assert.rejects(servicio.eliminar(1), {
    statusCode: 409,
    code: 'PROVEEDOR_CON_COMPRAS',
  });
  assert.equal(eliminado, false);
  assert.deepEqual(await servicio.eliminar(2), {
    id_proveedor: 2,
    eliminado: true,
  });
  assert.equal(eliminado, true);
});

test('eliminación traduce restricción FK concurrente a 409', async () => {
  const servicio = crearServicioProveedores({
    async obtenerPorId() { return proveedorFila(); },
    async contarCompras() { return 0; },
    async eliminar() {
      const error = new Error('referenced row');
      error.code = 'ER_ROW_IS_REFERENCED_2';
      throw error;
    },
  });

  await assert.rejects(servicio.eliminar(1), {
    statusCode: 409,
    code: 'PROVEEDOR_CON_COMPRAS',
  });
});
