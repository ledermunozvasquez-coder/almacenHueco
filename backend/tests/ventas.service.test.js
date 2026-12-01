const test = require('node:test');
const assert = require('node:assert/strict');
const { crearServicioVentas } = require('../src/services/ventas.service');

function filaVenta(id = 1) {
  return {
    id_venta: id,
    codigo: `VT-${id}`,
    id_cliente: 2,
    cliente: 'Cliente Mostrador',
    documento_cliente: '123',
    fecha: '2026-09-08',
    total: '100',
    pago: '100',
    saldo_pendiente: '0',
    tipo_transaccion: 'Contado',
    metodo_pago: 'Efectivo',
    estado: 'ACTIVA',
    detalles: [],
  };
}

test('listar normaliza filtros y comunica qué atributos no existen', async () => {
  let filtros;
  const servicio = crearServicioVentas({
    async listar(valor) {
      filtros = valor;
      return { data: [filaVenta()], meta: { page: 1, limit: 10, total: 1 } };
    },
    async obtenerPorId() { return null; },
  });
  const resultado = await servicio.listar({ q: ' VT-1 ', cliente: ' Ana ' });

  assert.equal(filtros.q, 'VT-1');
  assert.equal(filtros.cliente, 'Ana');
  assert.equal(resultado.data[0].iva, null);
  assert.equal(resultado.meta.total_origen, 'Ventas.valor_total');
  await assert.rejects(servicio.obtener(99), {
    statusCode: 404,
    code: 'VENTA_NO_ENCONTRADA',
  });
});

test('genera reportes con campos permitidos y bloquea los no físicos', async () => {
  let camposPdf;
  const servicio = crearServicioVentas({
    async listarParaReporte() { return [filaVenta()]; },
  }, {
    async generarPdfVentas({ ventas, total }) {
      camposPdf = { ventas, total };
      return Buffer.from('%PDF-test');
    },
    async generarExcelVentas({ campos }) {
      return Buffer.from(campos.join(','));
    },
  });

  const pdf = await servicio.generarReporte({
    formato: 'pdf',
    desde: '2026-09-01',
    hasta: '2026-09-30',
  });
  assert.equal(pdf.contenido.toString(), '%PDF-test');
  assert.equal(camposPdf.total, 100);

  const excel = await servicio.generarReporte({
    formato: 'xlsx',
    campos: 'codigo,total',
  });
  assert.equal(excel.contenido.toString(), 'codigo,total');

  await assert.rejects(servicio.generarReporte({
    formato: 'xlsx',
    campos: 'codigo,iva',
  }), {
    statusCode: 501,
    code: 'ESQUEMA_VENTAS_PENDIENTE',
  });
  await assert.rejects(servicio.generarReporte({ formato: 'xlsx' }), {
    statusCode: 422,
    code: 'CAMPOS_REPORTE_REQUERIDOS',
  });
});

test('bloquea escrituras sin consultar ni simular cambios físicos', async () => {
  const servicio = crearServicioVentas({
    async listar() { throw new Error('No debe consultar'); },
  });
  for (const operacion of [
    () => servicio.crear(),
    () => servicio.confirmar(),
    () => servicio.agregarProducto(),
    () => servicio.quitarProducto(),
    () => servicio.anular(),
    () => servicio.generarComprobante(),
    () => servicio.facturarPedido(),
  ]) {
    await assert.rejects(operacion(), {
      statusCode: 501,
      code: 'ESQUEMA_VENTAS_PENDIENTE',
    });
  }
});

test('rechaza archivos de reporte que superan 10 MiB', async () => {
  const servicio = crearServicioVentas({
    async listarParaReporte() { return [filaVenta()]; },
  }, {
    async generarExcelVentas() {
      return Buffer.alloc(10 * 1024 * 1024 + 1);
    },
  });
  await assert.rejects(servicio.generarReporte({
    formato: 'xlsx',
    campos: 'codigo',
  }), {
    statusCode: 413,
    code: 'REPORTE_VENTAS_SUPERA_LIMITE',
  });
});

test('rechaza formatos de reporte inválidos antes de consultar ventas', async () => {
  const servicio = crearServicioVentas({
    async listarParaReporte() {
      throw new Error('No debe consultar con un formato inválido');
    },
  });
  await assert.rejects(servicio.generarReporte({ formato: 'csv' }), {
    statusCode: 422,
    code: 'FORMATO_REPORTE_INVALIDO',
  });
});
