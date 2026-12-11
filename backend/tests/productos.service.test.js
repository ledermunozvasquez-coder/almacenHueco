const test = require('node:test');
const assert = require('node:assert/strict');
const {
  crearServicioProductos,
  calcularPrecioVenta,
} = require('../src/services/productos.service');

function filaProducto(id = 1, extra = {}) {
  return {
    id_producto: id,
    codigo: 'JSD-1',
    nombre: 'Jean azul',
    talla: '30',
    color: 'azul',
    id_categoria: 2,
    categoria: 'Jeans',
    precio_venta: '50000.00',
    estado: 1,
    existencia_fisica: 10,
    stock_reservado: 2,
    stock_minimo: 2,
    imagenes: [],
    ...extra,
  };
}

function repositorioBase(extra = {}) {
  const llamadas = { historial: [] };
  const repository = {
    llamadas,
    async ejecutarTransaccion(operacion) { return operacion({ conexion: true }); },
    async existeCodigo() { return false; },
    async obtenerCategoriaActiva() { return { id: 2, estado: 1 }; },
    async obtenerImpuestoPorDefecto() { return { id: 1, porcentaje: 19 }; },
    async obtenerMargenDetal() { return 25; },
    async crear(datos) { llamadas.crear = datos; return 9; },
    async crearInventario(datos) { llamadas.inventario = datos; return 4; },
    async obtenerPorId(id) { return filaProducto(id); },
    async obtenerCosto() { return { precio_compra: '40000.00', precio_venta: '50000.00' }; },
    async actualizar(id, cambios) { llamadas.actualizar = { id, cambios }; return true; },
    async actualizarStockMinimo(id, valor) { llamadas.stockMinimo = valor; },
    async contarDependencias() { return { ventas: 0, compras: 0, pedidos: 0, devoluciones: 0 }; },
    async eliminar(id) { llamadas.eliminar = id; return true; },
    async contarImagenes() { return 3; },
    async agregarImagen() { return 77; },
    ...extra,
  };
  return repository;
}

const historial = {
  registros: [],
  async registrar(datos) { this.registros.push(datos); return 1; },
};

test('calcularPrecioVenta aplica el margen detal y redondea a la centena', () => {
  assert.equal(calcularPrecioVenta(40000, 25), 50000);
  assert.equal(calcularPrecioVenta(40150, 25), 50200);
});

test('listar normaliza filtros y no expone costo', async () => {
  let filtros;
  const servicio = crearServicioProductos({
    async listar(valor) {
      filtros = valor;
      return { data: [filaProducto()], meta: { page: 1, limit: 10, total: 1 } };
    },
  }, {});

  const resultado = await servicio.listar({ q: ' Jean ', estado: 'activo' });
  assert.deepEqual(filtros, { page: 1, limit: 10, categoria: undefined, estado: 1, q: 'Jean' });
  assert.equal(resultado.data[0].precio_venta, 50000);
  assert.equal(resultado.data[0].existencia_disponible, 8);
  assert.equal(Object.hasOwn(resultado.data[0], 'precio_compra'), false);
  assert.equal(resultado.meta.costo_oculto, true);
});

test('obtener devuelve 404 cuando el producto no existe', async () => {
  const servicio = crearServicioProductos({ async obtenerPorId() { return null; } }, {});
  await assert.rejects(servicio.obtener('99'), { statusCode: 404, code: 'PRODUCTO_NO_ENCONTRADO' });
});

test('catalogo filtra por categoría, búsqueda, talla y color', async () => {
  let filtros;
  const servicio = crearServicioProductos({
    async listarCatalogo(valor) {
      filtros = valor;
      return [filaProducto()];
    },
  }, {});

  const resultado = await servicio.catalogo({ categoria: '2', q: ' jean ', talla: ' 30 ', color: 'azul' });
  assert.deepEqual(filtros, { talla: '30', color: 'azul', categoria: 2, q: 'jean' });
  assert.equal(resultado.data[0].agotado_fisicamente, false);
});

test('crear calcula precio, crea inventario, movimiento inicial e historial', async () => {
  const repository = repositorioBase();
  let movimiento;
  historial.registros = [];
  const servicio = crearServicioProductos(repository, {
    async registrarMovimientoInicial(datos) { movimiento = datos; return 5; },
  }, historial);

  const producto = await servicio.crear({
    codigo: ' JSD-1 ', nombre: 'Jean', id_categoria: 2, talla: '30', color: 'azul',
    costo: 40000, existencia_inicial: 12, stock_minimo: 2,
  }, { id: 3 });

  assert.equal(repository.llamadas.crear.codigo, 'JSD-1');
  assert.equal(repository.llamadas.crear.precio_venta, 50000);
  assert.deepEqual(repository.llamadas.inventario, { idProducto: 9, cantidad: 12, stockMinimo: 2 });
  assert.equal(movimiento.cantidad, 12);
  assert.equal(historial.registros[0].accion, 'CREAR');
  assert.equal(producto.id_producto, 9);
});

test('crear rechaza código duplicado, categoría inactiva y precio menor al costo', async () => {
  const datos = {
    codigo: 'X', nombre: 'Jean', id_categoria: 2, talla: '30', color: 'azul',
    costo: 40000, existencia_inicial: 0, stock_minimo: 0,
  };
  await assert.rejects(
    crearServicioProductos(repositorioBase({ async existeCodigo() { return true; } }), {}).crear(datos, { id: 1 }),
    { statusCode: 409, code: 'CODIGO_PRODUCTO_DUPLICADO' }
  );
  await assert.rejects(
    crearServicioProductos(repositorioBase({ async obtenerCategoriaActiva() { return { estado: 0 }; } }), {}).crear(datos, { id: 1 }),
    { statusCode: 422, code: 'CATEGORIA_NO_DISPONIBLE' }
  );
  await assert.rejects(
    crearServicioProductos(repositorioBase(), {}).crear({ ...datos, precio_venta: 100 }, { id: 1 }),
    { statusCode: 422, code: 'PRECIO_MENOR_COSTO' }
  );
});

test('actualizar recalcula el precio al cambiar el costo y registra historial', async () => {
  const repository = repositorioBase();
  historial.registros = [];
  const servicio = crearServicioProductos(repository, {}, historial);
  await servicio.actualizar(1, { costo: 48000, stock_minimo: 4 }, { id: 2 });
  assert.deepEqual(repository.llamadas.actualizar.cambios, { precio_compra: 48000, precio_venta: 60000 });
  assert.equal(repository.llamadas.stockMinimo, 4);
  assert.equal(historial.registros[0].valoresAnteriores.precio_compra, 40000);
});

test('cambiarEstado impide inactivar con reservas y guarda el motivo', async () => {
  const conReservas = crearServicioProductos(repositorioBase(), {}, null);
  await assert.rejects(
    conReservas.cambiarEstado(1, { estado: 'inactivo', motivo: 'Descontinuado' }, { id: 1 }),
    { statusCode: 409, code: 'PRODUCTO_CON_RESERVAS' }
  );

  const repository = repositorioBase({ async obtenerPorId(id) { return filaProducto(id, { stock_reservado: 0 }); } });
  const servicio = crearServicioProductos(repository, {}, null);
  const resultado = await servicio.cambiarEstado(1, { estado: 'inactivo', motivo: 'Descontinuado' }, { id: 1 });
  assert.equal(resultado.estado, 'inactivo');
  assert.deepEqual(repository.llamadas.actualizar.cambios, { estado: 0, motivo_inactivacion: 'Descontinuado' });
});

test('eliminar solo procede sin dependencias', async () => {
  const conVentas = crearServicioProductos(repositorioBase({
    async contarDependencias() { return { ventas: 2, compras: 0, pedidos: 0, devoluciones: 0 }; },
  }), {}, null);
  await assert.rejects(conVentas.eliminar(1, { id: 1 }), { statusCode: 409, code: 'PRODUCTO_CON_MOVIMIENTOS' });

  const repository = repositorioBase();
  const resultado = await crearServicioProductos(repository, {}, null).eliminar(1, { id: 1 });
  assert.deepEqual(resultado, { id_producto: 1, eliminado: true });
  assert.equal(repository.llamadas.eliminar, 1);
});

test('agregarImagenes respeta el máximo de cinco imágenes', async () => {
  const servicio = crearServicioProductos(repositorioBase(), {}, null);
  const resultado = await servicio.agregarImagenes(1, { imagenes: ['https://x.co/a.jpg', 'https://x.co/b.jpg'] });
  assert.equal(resultado.imagenes.length, 2);
  assert.equal(resultado.imagenes[0].orden, 4);
  await assert.rejects(
    servicio.agregarImagenes(1, { imagenes: ['a', 'b', 'c'] }),
    { statusCode: 422, code: 'LIMITE_IMAGENES' }
  );
});

test('ajustes se delegan al servicio central de inventario', async () => {
  let ajuste;
  const servicio = crearServicioProductos({}, {
    async ajustarExistencias(datos) {
      ajuste = datos;
      return { id_movimiento: 3 };
    },
  });
  const resultado = await servicio.ajustarExistencias('4', { cantidad_fisica: '12', motivo: 'Conteo físico' }, { id: 8 });
  assert.deepEqual(ajuste, { idProducto: 4, cantidadFisica: 12, motivo: 'Conteo físico', idUsuario: 8 });
  assert.deepEqual(resultado, { id_movimiento: 3 });
});

test('comportamiento combina ventas semanales y movimientos; falla si no existe el producto', async () => {
  const servicio = crearServicioProductos({
    async obtenerPorId() { return filaProducto(); },
    async listarVentasSemanales() {
      return [{ semana: '202625', unidades_vendidas: '2', total_vendido: '90.00' }];
    },
  }, {
    async listarMovimientos() {
      return { data: [{ id_movimiento: 2 }], meta: { page: 1, limit: 10, total: 1 } };
    },
  });
  const resultado = await servicio.comportamiento(1, { desde: '2026-01-01', hasta: '2026-01-31' });
  assert.deepEqual(resultado.data.ventas_semanales, [{ semana: 202625, unidades_vendidas: 2, total_vendido: 90 }]);

  const ausente = crearServicioProductos({ async obtenerPorId() { return null; } }, {});
  await assert.rejects(ausente.comportamiento(9, {}), { statusCode: 404, code: 'PRODUCTO_NO_ENCONTRADO' });
});
