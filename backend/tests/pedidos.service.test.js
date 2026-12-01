const test = require('node:test');
const assert = require('node:assert/strict');
const { crearServicioPedidos } = require('../src/services/pedidos.service');

function filaPedido(id = 1) {
  return {
    id_pedido: id,
    codigo: `PED-${String(id).padStart(3, '0')}`,
    id_cliente: 2,
    cliente: 'Ever Julio',
    documento_cliente: '1001234567',
    id_vendedor: 1,
    vendedor: 'Clara El Hueco',
    fecha_pedido: '2026-09-12',
    fecha_registro: '2026-09-12',
    fecha_vencimiento: null,
    estado: 'pendiente',
    observaciones: null,
    total_calculado: '50000.00',
    detalles: [],
  };
}

test('listar normaliza filtros y añade metadatos de columnas ausentes', async () => {
  let filtros;
  const servicio = crearServicioPedidos({
    async listar(valor) {
      filtros = valor;
      return { data: [filaPedido()], meta: { page: 1, limit: 10, total: 1 } };
    },
  });
  const resultado = await servicio.listar({ q: ' PED-001 ', estado: 'pendiente' });

  assert.deepEqual(filtros, {
    page: 1,
    limit: 10,
    q: 'PED-001',
    estado: 'pendiente',
    desde: undefined,
    hasta: undefined,
    cliente: '',
  });
  assert.equal(resultado.data[0].total, 50000);
  assert.equal(resultado.meta.total_origen, 'Suma de Detalle_pedido.precio_total');
  assert.ok(resultado.meta.campos_no_disponibles.includes('Producto.stock_reservado'));
});

test('obtener devuelve el detalle físico y 404 cuando no existe', async () => {
  const servicio = crearServicioPedidos({
    async obtenerPorId(id) { return id === 1 ? filaPedido() : null; },
  });
  assert.equal((await servicio.obtener(1)).data.codigo, 'PED-001');
  await assert.rejects(servicio.obtener(99), {
    statusCode: 404,
    code: 'PEDIDO_NO_ENCONTRADO',
  });
});

test('operaciones que requieren campos y reservas se bloquean con detalle explícito', async () => {
  const servicio = crearServicioPedidos({});
  const operaciones = [
    ['crear', 'crear_pedido'],
    ['crearPropio', 'crear_pedido_cliente'],
    ['listarPropios', 'listar_pedidos_propios'],
    ['agregarProducto', 'agregar_producto'],
    ['quitarProducto', 'quitar_producto'],
    ['cambiarEstado', 'cambiar_estado'],
    ['anular', 'anular_pedido'],
    ['generarPdf', 'generar_pdf_completo'],
    ['listarPorVencer', 'listar_pedidos_por_vencer'],
    ['enviar', 'registrar_envio'],
    ['generarReporte', 'generar_reporte'],
  ];

  for (const [metodo, operacion] of operaciones) {
    await assert.rejects(servicio[metodo](), (error) => (
      error.statusCode === 501
      && error.code === 'ESQUEMA_PEDIDOS_PENDIENTE'
      && error.details.operacion === operacion
    ));
  }
});
