const test = require('node:test');
const assert = require('node:assert/strict');
const { crearServicioCompras } = require('../src/services/compras.service');

function filaCompra(id = 1) {
  return {
    id_compra: id,
    codigo: `COMP-${String(id).padStart(3, '0')}`,
    id_proveedor: 2,
    proveedor: 'Textiles del Sur',
    nit_proveedor: '812345678',
    total: '120000',
    observaciones: null,
    fecha_registro: '2026-09-10 10:00:00',
    fecha_actualizacion: null,
    detalles: [],
  };
}

test('listar normaliza filtros y aplica el estado', async () => {
  let filtros;
  const servicio = crearServicioCompras({
    async listar(valor) {
      filtros = valor;
      return { data: [filaCompra()], meta: { page: 1, limit: 10, total: 1 } };
    },
  });
  const resultado = await servicio.listar({ q: ' COMP-001 ', proveedor: ' Textiles ' });

  assert.deepEqual(filtros, {
    estado: undefined,
    page: 1,
    limit: 10,
    q: 'COMP-001',
    proveedor: 'Textiles',
    desde: undefined,
    hasta: undefined,
  });
  assert.equal(resultado.data[0].codigo, 'COMP-001');
  await servicio.listar({ estado: 'anulada' });
  assert.equal(filtros.estado, 'anulada');
});

test('obtener devuelve detalle físico y 404 para compra inexistente', async () => {
  const servicio = crearServicioCompras({
    async obtenerPorId(id) { return id === 1 ? filaCompra() : null; },
  });
  const resultado = await servicio.obtener(1);
  assert.equal(resultado.data.id_compra, 1);
  assert.deepEqual(resultado.data.detalles, []);
  await assert.rejects(servicio.obtener(99), {
    statusCode: 404,
    code: 'COMPRA_NO_ENCONTRADA',
  });
});

function repositorioCompras(extra = {}) {
  const llamadas = { detalles: [], costos: [] };
  return {
    llamadas,
    async ejecutarTransaccion(operacion) { return operacion({ tx: true }); },
    async obtenerProveedor(id) { return id === 2 ? { id: 2, estado: 1 } : (id === 3 ? { id: 3, estado: 0 } : null); },
    async obtenerProductos(ids) { return ids.filter((id) => id !== 99).map((id) => ({ id, estado: 1 })); },
    async generarCodigo() { return 'COMP-010'; },
    async crear(datos) { llamadas.crear = datos; return 10; },
    async crearDetalle(datos) { llamadas.detalles.push(datos); },
    async actualizarCostoProducto(id, costo) { llamadas.costos.push([id, costo]); },
    async marcarAnulada(datos) { llamadas.anulada = datos; return true; },
    async obtenerPorId(id) {
      if (id === 10) return { ...filaCompra(10), estado: 'registrada', detalles: [{ id_producto: 3, cantidad: 2 }] };
      if (id === 11) return { ...filaCompra(11), estado: 'anulada', detalles: [] };
      return null;
    },
    ...extra,
  };
}

test('crear registra cabecera, detalles, costo e inventario en una transacción', async () => {
  const repository = repositorioCompras();
  const entradas = [];
  const servicio = crearServicioCompras(repository, {}, {
    async registrarEntrada(datos) { entradas.push(datos); },
  });
  const compra = await servicio.crear({
    id_proveedor: 2,
    metodo_pago: 'efectivo',
    fecha_compra: '2026-09-10',
    productos: [{ id_producto: 3, cantidad: 2, costo_unitario: 60000 }, { id_producto: 4, cantidad: 1, costo_unitario: 1500.5 }],
  }, { id: 1 });

  assert.equal(compra.id_compra, 10);
  assert.equal(repository.llamadas.crear.total, 121500.5);
  assert.equal(repository.llamadas.crear.codigo, 'COMP-010');
  assert.equal(repository.llamadas.detalles.length, 2);
  assert.deepEqual(repository.llamadas.costos[0], [3, 60000]);
  assert.equal(entradas[0].motivo, 'Compra COMP-010');
  assert.deepEqual(entradas[0].conexion, { tx: true });
});

test('crear rechaza proveedor inexistente o inactivo, productos repetidos o inexistentes', async () => {
  const servicio = crearServicioCompras(repositorioCompras(), {}, { async registrarEntrada() {} });
  const base = { metodo_pago: 'efectivo', fecha_compra: '2026-09-10', productos: [{ id_producto: 3, cantidad: 1, costo_unitario: 10 }] };
  await assert.rejects(servicio.crear({ ...base, id_proveedor: 9 }, { id: 1 }), { statusCode: 422, code: 'PROVEEDOR_NO_EXISTE' });
  await assert.rejects(servicio.crear({ ...base, id_proveedor: 3 }, { id: 1 }), { statusCode: 409, code: 'PROVEEDOR_INACTIVO' });
  await assert.rejects(servicio.crear({
    ...base, id_proveedor: 2, productos: [...base.productos, ...base.productos],
  }, { id: 1 }), { statusCode: 422, code: 'PRODUCTO_REPETIDO' });
  await assert.rejects(servicio.crear({
    ...base, id_proveedor: 2, productos: [{ id_producto: 99, cantidad: 1, costo_unitario: 10 }],
  }, { id: 1 }), { statusCode: 422, code: 'PRODUCTO_NO_EXISTE' });
});

test('anular revierte inventario y rechaza compras ya anuladas o inexistentes', async () => {
  const repository = repositorioCompras();
  const reversiones = [];
  const servicio = crearServicioCompras(repository, {}, {
    async revertirEntrada(datos) { reversiones.push(datos); },
  });
  await servicio.anular(10, { motivo: 'Error de digitación' }, { id: 1 });
  assert.deepEqual(repository.llamadas.anulada, { id: 10, motivo: 'Error de digitación' });
  assert.equal(reversiones[0].cantidad, 2);
  await assert.rejects(servicio.anular(11, { motivo: 'x' }, { id: 1 }), { statusCode: 409, code: 'COMPRA_YA_ANULADA' });
  await assert.rejects(servicio.anular(99, { motivo: 'x' }, { id: 1 }), { statusCode: 404, code: 'COMPRA_NO_ENCONTRADA' });
});

test('PDF individual incluye compra física y devuelve 404 si no existe', async () => {
  let compraPdf;
  const servicio = crearServicioCompras({
    async obtenerPorId(id) { return id === 1 ? filaCompra() : null; },
  }, {
    async generarPdfCompra(compra) {
      compraPdf = compra;
      return Buffer.from('%PDF-test');
    },
  });

  const pdf = await servicio.generarPdf(1);
  assert.equal(pdf.nombre, 'compra-1.pdf');
  assert.equal(pdf.contenido.toString(), '%PDF-test');
  assert.equal(compraPdf.estado, null);
  await assert.rejects(servicio.generarPdf(99), {
    statusCode: 404,
    code: 'COMPRA_NO_ENCONTRADA',
  });
});

test('PDF superior a 10 MiB se rechaza sin devolverlo como respuesta válida', async () => {
  const servicio = crearServicioCompras({
    async obtenerPorId() { return filaCompra(); },
    async listarDelPeriodo() { return [filaCompra()]; },
  }, {
    async generarPdfCompra() { return Buffer.alloc(10 * 1024 * 1024 + 1); },
    async generarPdfPeriodo() { return Buffer.alloc(10 * 1024 * 1024 + 1); },
  });

  await assert.rejects(servicio.generarPdf(1), {
    statusCode: 413,
    code: 'PDF_SUPERA_LIMITE',
  });
  await assert.rejects(servicio.generarReporteMensual('2026-09'), {
    statusCode: 413,
    code: 'PDF_SUPERA_LIMITE',
  });
});

test('reporte mensual calcula límites, total y no consulta periodo inválido', async () => {
  let periodo;
  let datosPdf;
  const servicio = crearServicioCompras({
    async listarDelPeriodo(valor) {
      periodo = valor;
      return [filaCompra(1), { ...filaCompra(2), total: '300' }];
    },
  }, {
    async generarPdfPeriodo(datos) {
      datosPdf = datos;
      return Buffer.from('%PDF-periodo');
    },
  });

  const reporte = await servicio.generarReporteMensual('2026-09');
  assert.deepEqual(periodo, {
    desde: '2026-09-01 00:00:00',
    hasta: '2026-10-01 00:00:00',
  });
  assert.equal(datosPdf.total, 120300);
  assert.equal(reporte.nombre, 'compras-2026-09.pdf');
  assert.equal(reporte.contenido.toString(), '%PDF-periodo');
  await assert.rejects(servicio.generarReporteMensual('2026-13'), {
    statusCode: 422,
    code: 'MES_INVALIDO',
  });
});
