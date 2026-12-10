const test = require('node:test');
const assert = require('node:assert/strict');
const { crearServicioCategorias } = require('../src/services/categorias.service');

function filaCategoria(overrides = {}) {
  return {
    id_categoria: 2,
    nombre: 'Jeans',
    descripcion: 'Pantalones',
    fecha_creacion: '2026-09-01',
    fecha_actualizacion: null,
    estado: 1,
    cantidad_productos: 0,
    productos: [],
    ...overrides,
  };
}

test('crea categorías raíz y subcategorías de un solo nivel', async () => {
  let recibidos;
  const servicio = crearServicioCategorias({
    async existeNombre() {
      return false;
    },
    async obtenerPorId(id) {
      if (id === 1) return filaCategoria({ id_categoria: 1, id_categoria_padre: null });
      if (id === 5) return filaCategoria({ id_categoria: 5, id_categoria_padre: 1 });
      if (id === 6) return filaCategoria({ id_categoria: 6, estado: 0 });
      return null;
    },
    async crear(datos) {
      recibidos = datos;
      return filaCategoria();
    },
  });

  const creada = await servicio.crear({ nombre: 'Jeans', descripcion: 'Pantalones' });
  assert.equal(creada.estado, 'activa');
  assert.equal(recibidos.nombre, 'Jeans');
  await servicio.crear({ nombre: 'Dama', descripcion: 'Ropa de dama', id_categoria_padre: 1 });
  assert.equal(recibidos.id_categoria_padre, 1);
  await assert.rejects(
    servicio.crear({ nombre: 'Nieta', descripcion: 'x', id_categoria_padre: 5 }),
    { statusCode: 422, code: 'JERARQUIA_MAXIMA' }
  );
  await assert.rejects(
    servicio.crear({ nombre: 'Hija', descripcion: 'x', id_categoria_padre: 6 }),
    { statusCode: 409, code: 'CATEGORIA_PADRE_INACTIVA' }
  );
  await assert.rejects(
    servicio.crear({ nombre: 'Hija', descripcion: 'x', id_categoria_padre: 77 }),
    { statusCode: 422, code: 'CATEGORIA_PADRE_NO_EXISTE' }
  );
});

test('rechaza nombres duplicados y devuelve lista con estado normalizado', async () => {
  const servicioDuplicados = crearServicioCategorias({
    async existeNombre() {
      return true;
    },
  });
  await assert.rejects(
    servicioDuplicados.crear({ nombre: 'Jeans', descripcion: 'Pantalones' }),
    (error) => error.statusCode === 409 && error.code === 'CATEGORIA_DUPLICADA'
  );

  const servicioLista = crearServicioCategorias({
    async listar(filtros) {
      assert.deepEqual(filtros, {
        page: 2,
        limit: 5,
        estado: 0,
        q: 'jean',
      });
      return {
        data: [filaCategoria({ estado: 0 })],
        meta: { page: 2, limit: 5, total: 1 },
      };
    },
  });
  const resultado = await servicioLista.listar({
    page: '2',
    limit: '5',
    estado: 'inactiva',
    q: ' jean ',
  });
  assert.equal(resultado.data[0].estado, 'inactiva');
  assert.deepEqual(resultado.meta, { page: 2, limit: 5, total: 1 });
});

test('no elimina categorías con productos y permite eliminar las vacías', async () => {
  let eliminado = false;
  const servicio = crearServicioCategorias({
    async obtenerPorId() {
      return filaCategoria();
    },
    async contarProductos() {
      return 2;
    },
    async eliminar() {
      eliminado = true;
      return true;
    },
  });

  await assert.rejects(
    servicio.eliminar(2),
    (error) => error.statusCode === 409 && error.code === 'CATEGORIA_CON_PRODUCTOS'
  );
  assert.equal(eliminado, false);

  const servicioVacio = crearServicioCategorias({
    async obtenerPorId() {
      return filaCategoria();
    },
    async contarProductos() {
      return 0;
    },
    async eliminar() {
      return true;
    },
  });
  await servicioVacio.eliminar(2);
});

test('actualizar registra historial y restaurar recupera la versión anterior', async () => {
  let estadoActual = filaCategoria();
  const registros = [];
  const repository = {
    async obtenerPorId() { return estadoActual; },
    async existeNombre() { return false; },
    async ejecutarTransaccion(operacion) { return operacion({}); },
    async actualizar(id, cambios) {
      estadoActual = { ...estadoActual, ...cambios };
      return estadoActual;
    },
  };
  const historial = {
    async registrar(datos) { registros.push({ id_historial: registros.length + 1, ...datos }); },
    async listarPorRegistro() { return registros; },
    async obtener({ idHistorial }) {
      const registro = registros.find((fila) => fila.id_historial === idHistorial);
      return registro ? { ...registro, valores_anteriores: registro.valoresAnteriores } : null;
    },
  };
  const servicio = crearServicioCategorias(repository, historial);

  const editada = await servicio.actualizar(2, { nombre: 'Jeans dama' }, { id: 1 });
  assert.equal(editada.nombre, 'Jeans dama');
  assert.deepEqual(registros[0].valoresAnteriores, { nombre: 'Jeans', descripcion: 'Pantalones' });

  const lista = await servicio.obtenerHistorial(2);
  assert.equal(lista.meta.total, 1);

  const restaurada = await servicio.restaurarHistorial(2, 1, { id: 1 });
  assert.equal(restaurada.nombre, 'Jeans');
  assert.equal(registros[1].accion, 'RESTAURAR');

  await assert.rejects(servicio.restaurarHistorial(2, 99, { id: 1 }), {
    statusCode: 404,
    code: 'HISTORIAL_NO_ENCONTRADO',
  });
});
