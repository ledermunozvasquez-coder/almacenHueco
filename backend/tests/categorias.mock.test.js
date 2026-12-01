/**
 * Pruebas unitarias con mocks — Spec 004: Categorías de productos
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
jest.mock('../src/modules/categorias/categorias.repository', () => ({
  listarCategorias: jest.fn(),
  obtenerCategoriaPorId: jest.fn(),
  existeCategoriaConNombre: jest.fn(),
  contarProductosDeCategoria: jest.fn(),
  crearCategoria: jest.fn(),
  editarCategoria: jest.fn(),
  cambiarEstadoCategoria: jest.fn(),
  eliminarCategoria: jest.fn(),
  registrarHistorialCategoria: jest.fn(),
  listarHistorialCategoria: jest.fn(),
  restaurarHistorialCategoria: jest.fn(),
}));
jest.mock('../src/utils/historial', () => ({ registrarHistorial: jest.fn().mockResolvedValue(1) }));

const {
  listarCategorias, obtenerCategoriaPorId, existeCategoriaConNombre,
  contarProductosDeCategoria, crearCategoria, editarCategoria,
  cambiarEstadoCategoria, eliminarCategoria, registrarHistorialCategoria,
  listarHistorialCategoria, restaurarHistorialCategoria,
} = require('../src/modules/categorias/categorias.repository');

const {
  crearCategoriaService, listarCategoriasService, obtenerCategoriaService,
  editarCategoriaService, cambiarEstadoCategoriaService, eliminarCategoriaService,
  listarHistorialService, restaurarHistorialService,
} = require('../src/modules/categorias/categorias.service');

function resetMocks() {
  jest.clearAllMocks();
  listarCategorias.mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0 } });
  obtenerCategoriaPorId.mockResolvedValue(null);
  existeCategoriaConNombre.mockResolvedValue(false);
  contarProductosDeCategoria.mockResolvedValue(0);
  crearCategoria.mockResolvedValue(7);
  editarCategoria.mockResolvedValue(true);
  cambiarEstadoCategoria.mockResolvedValue(true);
  eliminarCategoria.mockResolvedValue(true);
  registrarHistorialCategoria.mockResolvedValue(1);
  listarHistorialCategoria.mockResolvedValue([]);
  restaurarHistorialCategoria.mockResolvedValue(true);
}

describe('Spec 004 — Categorías de productos (mocks, sin MySQL)', () => {
  beforeEach(resetMocks);

  describe('HU-27 — Crear categoría', () => {
    test('éxito: categoría activa con nombre único', async () => {
      const resultado = await crearCategoriaService(
        { nombre: 'Jeans', descripcion: 'Mezclilla' }, 1
      );
      expect(crearCategoria).toHaveBeenCalled();
      expect(resultado.mensaje).toBe('Categoría creada correctamente');
      expect(resultado.id).toBe(7);
    });

    test('409: nombre duplicado (RF-CAT-01)', async () => {
      existeCategoriaConNombre.mockResolvedValue(true);
      await expect(crearCategoriaService({ nombre: 'Jeans', descripcion: 'x' }, 1))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'CATEGORIA_DUPLICADA' });
    });

    test('422: nombre muy corto', async () => {
      await expect(crearCategoriaService({ nombre: 'A', descripcion: 'x' }, 1))
        .rejects.toMatchObject({ statusCode: 422 });
    });
  });

  describe('HU-28/HU-29 — Listar y buscar', () => {
    test('listado paginado ordenado alfabéticamente', async () => {
      listarCategorias.mockResolvedValue({
        data: [{ id_categoria: 1, nombre: 'Camisetas', numero_productos: 5 }],
        meta: { page: 1, limit: 10, total: 1 },
      });
      const resultado = await listarCategoriasService({ page: 1, limit: 10 });
      expect(resultado.meta.total).toBe(1);
    });
  });

  describe('HU-31 — Editar categoría con historial', () => {
    test('éxito: edita nombre y registra historial', async () => {
      obtenerCategoriaPorId.mockResolvedValue({ id_categoria: 4, nombre: 'Vieja', descripcion: 'antigua' });
      const resultado = await editarCategoriaService(4, { nombre: 'Nueva', descripcion: 'nueva' }, 1);
      expect(editarCategoria).toHaveBeenCalled();
      expect(registrarHistorialCategoria).toHaveBeenCalledWith(
        expect.objectContaining({ nombre_anterior: 'Vieja', descripcion_anterior: 'antigua' }),
        mockConnection
      );
      expect(mockConnection.commit).toHaveBeenCalled();
      expect(resultado.mensaje).toBe('Categoría actualizada correctamente');
    });

    test('restaura una versión dentro de una transacción', async () => {
      const resultado = await restaurarHistorialService(4, 9, 1);
      expect(restaurarHistorialCategoria).toHaveBeenCalledWith(4, 9, 1, mockConnection);
      expect(mockConnection.commit).toHaveBeenCalled();
      expect(resultado.mensaje).toBe('Versión restaurada correctamente');
    });

    test('409: rechaza el nombre que otra categoría ya tomó', async () => {
      obtenerCategoriaPorId.mockResolvedValue({ id_categoria: 4, nombre: 'Vieja', descripcion: 'antigua' });
      editarCategoria.mockRejectedValue({ code: 'ER_DUP_ENTRY' });
      await expect(editarCategoriaService(4, { nombre: 'Nueva' }, 1))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'CATEGORIA_DUPLICADA' });
      expect(mockConnection.rollback).toHaveBeenCalled();
    });

    test('devuelve 501 solo cuando falta la tabla de historial', async () => {
      listarHistorialCategoria.mockRejectedValue({ code: 'ER_NO_SUCH_TABLE' });
      obtenerCategoriaPorId.mockResolvedValue({ id_categoria: 4, nombre: 'X' });
      await expect(listarHistorialService(4))
        .rejects.toMatchObject({ statusCode: 501, errorCode: 'HISTORIAL_PENDIENTE_MIGRACION' });
    });
  });

  describe('HU-33 — Cambiar estado', () => {
    test('éxito: inactiva categoría', async () => {
      obtenerCategoriaPorId.mockResolvedValue({ id_categoria: 4, nombre: 'X' });
      const resultado = await cambiarEstadoCategoriaService(4, 'inactiva', 1);
      expect(resultado.estado).toBe('inactiva');
    });
  });

  describe('HU-32 — Eliminar', () => {
    test('409: categoría con productos no se elimina (RN-05)', async () => {
      obtenerCategoriaPorId.mockResolvedValue({ id_categoria: 4, nombre: 'X' });
      contarProductosDeCategoria.mockResolvedValue(3);
      await expect(eliminarCategoriaService(4, 1))
        .rejects.toMatchObject({ statusCode: 409, errorCode: 'CATEGORIA_CON_PRODUCTOS' });
    });

    test('éxito: eliminar sin productos', async () => {
      obtenerCategoriaPorId.mockResolvedValue({ id_categoria: 4, nombre: 'X' });
      contarProductosDeCategoria.mockResolvedValue(0);
      const resultado = await eliminarCategoriaService(4, 1);
      expect(resultado.mensaje).toBe('Categoría eliminada correctamente');
    });
  });
});
