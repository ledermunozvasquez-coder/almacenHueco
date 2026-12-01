/**
 * Pruebas unitarias con mocks — Spec 005: Productos e inventario
 * NO requieren conexión a MySQL.
 */

const mockConnection = {
  beginTransaction: jest.fn().mockResolvedValue(undefined),
  commit: jest.fn().mockResolvedValue(undefined),
  rollback: jest.fn().mockResolvedValue(undefined),
  release: jest.fn(),
  query: jest.fn(),
};
jest.mock('../src/config/db', () => ({
  pool: { query: jest.fn(), getConnection: jest.fn().mockResolvedValue(mockConnection) },
}));
jest.mock('../src/modules/productos/productos.repository', () => ({
  listarProductos: jest.fn(),
  buscarProductos: jest.fn(),
  obtenerProductoPorId: jest.fn(),
  categoriaActiva: jest.fn(),
  existeProductoConCodigo: jest.fn(),
  crearProducto: jest.fn(),
  calcularPrecioDetal: jest.fn((c) => Math.round((parseFloat(c) || 0) * 1.25 * 100) / 100),
  calcularPrecioMayorista: jest.fn((c) => Math.round((parseFloat(c) || 0) * 1.20 * 100) / 100),
  upsertInventario: jest.fn(),
  obtenerInventarioPorProducto: jest.fn(),
  registrarMovimientoInventario: jest.fn(),
  editarProducto: jest.fn(),
  cambiarEstadoProducto: jest.fn(),
  contarTransaccionesProducto: jest.fn(),
  contarMovimientosDeInventario: jest.fn(),
  eliminarProducto: jest.fn(),
  productosSinVentas: jest.fn(),
  existenciasBajas: jest.fn(),
  ajustarExistencia: jest.fn(),
  listarMovimientos: jest.fn(),
  comportamientoProducto: jest.fn(),
  catalogo: jest.fn(),
}));
jest.mock('../src/utils/historial', () => ({ registrarHistorial: jest.fn().mockResolvedValue(1) }));

const {
  categoriaActiva, existeProductoConCodigo, crearProducto, upsertInventario,
  obtenerInventarioPorProducto, registrarMovimientoInventario, editarProducto,
  cambiarEstadoProducto, contarTransaccionesProducto, contarMovimientosDeInventario,
  eliminarProducto, obtenerProductoPorId, existenciasBajas,
  productosSinVentas, listarMovimientos, comportamientoProducto, catalogo, ajustarExistencia,
} = require('../src/modules/productos/productos.repository');

const {
  crearProductoService, obtenerProductoService, editarProductoService,
  cambiarEstadoProductoService, eliminarProductoService, ajustarExistenciaService,
  existenciasBajasService, productosSinVentasService, catalogoService,
  precioMayorista, precioDetal,
} = require('../src/modules/productos/productos.service');

function resetMocks() {
  jest.clearAllMocks();
  categoriaActiva.mockResolvedValue(true);
  existeProductoConCodigo.mockResolvedValue(false);
  crearProducto.mockResolvedValue(11);
  upsertInventario.mockResolvedValue(101);
  obtenerInventarioPorProducto.mockResolvedValue({ id: 101, cantidad: 12 });
  registrarMovimientoInventario.mockResolvedValue(undefined);
  editarProducto.mockResolvedValue(true);
  cambiarEstadoProducto.mockResolvedValue(true);
  contarTransaccionesProducto.mockResolvedValue(0);
  contarMovimientosDeInventario.mockResolvedValue(0);
  eliminarProducto.mockResolvedValue(true);
  ajustarExistencia.mockResolvedValue({
    id_producto: 11,
    existencia_anterior: 12,
    existencia_nueva: 10,
    diferencia: -2,
  });
  obtenerProductoPorId.mockResolvedValue({
    id_producto: 11, nombre: 'Jean', precio_compra: 40000, precio_venta: 50000,
    existencia_disponible: 12, estado: 'activo',
  });
  existenciasBajas.mockResolvedValue([]);
  productosSinVentas.mockResolvedValue([]);
  listarMovimientos.mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0 } });
  comportamientoProducto.mockResolvedValue({ id_producto: 1, unidades_vendidas: 0, movimientos: [], ventas: [] });
  catalogo.mockResolvedValue({ data: [], meta: { page: 1, limit: 50, total: 0 } });
}

describe('Spec 005 — Productos e inventario (mocks, sin MySQL)', () => {
  beforeEach(resetMocks);

  describe('HU-34 — Crear producto', () => {
    const datos = {
      nombre: 'Jean slim dama', descripcion: 'Mezclilla', id_categoria: 2,
      talla: '30', color: 'azul', codigo: 'JSD-2045-30-AZ',
      costo: 40000, existencia_inicial: 12, stock_minimo: 5, estado: 'activo',
    };

    test('501: creación bloqueada hasta persistir los campos obligatorios de producto', async () => {
      await expect(crearProductoService(datos, 1))
        .rejects.toMatchObject({ statusCode: 501, errorCode: 'PRODUCTO_PENDIENTE_MIGRACION' });
      expect(crearProducto).not.toHaveBeenCalled();
      expect(upsertInventario).not.toHaveBeenCalled();
    });

    test('422: el código SKU es obligatorio', async () => {
      await expect(crearProductoService({ ...datos, codigo: '' }, 1))
        .rejects.toMatchObject({ statusCode: 422, errorCode: 'CODIGO_REQUERIDO' });
    });

    test('409: categoría inactiva', async () => {
      categoriaActiva.mockResolvedValue(false);
      await expect(crearProductoService(datos, 1))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'CATEGORIA_INACTIVA' });
    });

    test('422: costo negativo', async () => {
      await expect(crearProductoService({ ...datos, costo: -5000 }, 1))
        .rejects.toMatchObject({ statusCode: 422, errorCode: 'COSTO_INVALIDO' });
    });

    test('422: existencia inicial inválida', async () => {
      await expect(crearProductoService({ ...datos, existencia_inicial: -2 }, 1))
        .rejects.toMatchObject({ statusCode: 422 });
    });
  });

  describe('Reglas de precio (RN-06)', () => {
    test('costo 40.000 → mayorista 48.000 y detal 50.000 (ejemplo de la spec)', () => {
      expect(precioMayorista(40000)).toBe(48000);
      expect(precioDetal(40000)).toBe(50000);
    });
  });

  describe('HU-35 — Editar producto', () => {
    test('éxito: edita datos sin tocar existencia (RF-PRD-07)', async () => {
      obtenerProductoPorId.mockResolvedValue({ id_producto: 11, nombre: 'Jean' });
      const resultado = await editarProductoService(11, { nombre: 'Jean actualizado', costo: 42000 }, 1);
      expect(editarProducto).toHaveBeenCalled();
      expect(resultado.mensaje).toBe('Producto modificado correctamente');
    });

    test('404: producto inexistente', async () => {
      obtenerProductoPorId.mockResolvedValue(null);
      await expect(obtenerProductoService(999)).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  describe('HU-36 — Cambiar estado', () => {
    test('501: bloquea el cambio porque el motivo no se persiste en el esquema', async () => {
      obtenerProductoPorId.mockResolvedValue({ id_producto: 11, nombre: 'Jean' });
      await expect(cambiarEstadoProductoService(11, 'inactivo', 'Descontinuado', 1))
        .rejects.toMatchObject({
          statusCode: 501,
          errorCode: 'CAMBIO_ESTADO_PRODUCTO_PENDIENTE_MIGRACION',
        });
    });
  });

  describe('HU-41 — Eliminar producto', () => {
    test('409: producto con transacciones no se elimina (RN-08)', async () => {
      obtenerProductoPorId.mockResolvedValue({ id_producto: 11, nombre: 'Jean' });
      contarTransaccionesProducto.mockResolvedValue(2);
      await expect(eliminarProductoService(11, 1))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'PRODUCTO_CON_TRANSACCIONES' });
    });

    test('éxito: eliminar sin transacciones', async () => {
      obtenerProductoPorId.mockResolvedValue({ id_producto: 11, nombre: 'Jean' });
      const resultado = await eliminarProductoService(11, 1);
      expect(eliminarProducto).toHaveBeenCalledWith(11, expect.any(Object));
      expect(resultado.mensaje).toBe('Producto eliminado correctamente');
    });
  });

  describe('HU-43 — Ajuste de existencia y kardex', () => {
    test('éxito: ajusta existencia y registra movimiento', async () => {
      obtenerInventarioPorProducto.mockResolvedValue({ id: 101, cantidad: 12 });
      const resultado = await ajustarExistenciaService(11, 10, 'Conteo físico', 1);
      expect(ajustarExistencia).toHaveBeenCalledWith(11, 10, 'Conteo físico', 1, expect.any(Object));
      expect(resultado.existencia_nueva).toBe(10);
      expect(resultado.diferencia).toBe(-2);
      expect(resultado.mensaje).toBe('Existencia ajustada correctamente');
    });

    test('422: motivo obligatorio', async () => {
      await expect(ajustarExistenciaService(11, 10, '', 1))
        .rejects.toMatchObject({ statusCode: 422, errorCode: 'MOTIVO_REQUERIDO' });
    });
  });

  describe('HU-42/HU-44 — Alertas y catálogo', () => {
    test('existencias bajas devuelve listado', async () => {
      existenciasBajas.mockResolvedValue([{ id_producto: 4, existencia_disponible: 2, stock_minimo: 3 }]);
      const data = await existenciasBajasService();
      expect(data.length).toBe(1);
    });

    test('catálogo público sin token', async () => {
      catalogo.mockResolvedValue({
        data: [{ id_producto: 1, nombre: 'Camiseta', precio_detal: 25000, estado_existencia: 'disponible' }],
        meta: { page: 1, limit: 50, total: 1 },
      });
      const resultado = await catalogoService({}, 'detal');
      expect(resultado.data[0].precio).toBe(25000);
    });
  });
});
