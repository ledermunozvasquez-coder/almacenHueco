process.env.JWT_SECRET = 'test-secret-for-route-audit';

jest.mock('../src/modules/usuarios/usuarios.controller', () => ({
  crearUsuarioController: (req, res) => res.status(200).end(),
  listarUsuariosController: (req, res) => res.status(200).end(),
  obtenerUsuarioController: (req, res) => res.status(200).end(),
  editarUsuarioController: (req, res) => res.status(200).end(),
  cambiarEstadoUsuarioController: (req, res) => res.status(200).end(),
  eliminarUsuarioController: (req, res) => res.status(200).end(),
  obtenerMiPerfilController: (req, res) => res.status(200).json({ handler: 'get-profile' }),
  editarMiPerfilController: (req, res) => res.status(200).json({ handler: 'put-profile' }),
  reporteUsuariosController: (req, res) => res.status(200).end(),
}));

jest.mock('../src/modules/categorias/categorias.controller', () => ({
  crearCategoriaController: (req, res) => res.status(200).end(),
  listarCategoriasController: (req, res) => res.status(200).end(),
  obtenerCategoriaController: (req, res) => res.status(200).end(),
  editarCategoriaController: (req, res) => res.status(200).json({ handler: 'patch-category' }),
  cambiarEstadoCategoriaController: (req, res) => res.status(200).end(),
  eliminarCategoriaController: (req, res) => res.status(200).end(),
  listarHistorialController: (req, res) => res.status(200).end(),
  restaurarHistorialController: (req, res) => res.status(200).end(),
}));

jest.mock('../src/modules/productos/productos.controller', () => ({
  crearProductoController: (req, res) => res.status(200).end(),
  subirImagenesProductoController: (req, res) => res.status(201).end(),
  listarProductosController: (req, res) => res.status(200).end(),
  buscarProductosController: (req, res) => res.status(200).end(),
  obtenerProductoController: (req, res) => res.status(200).end(),
  editarProductoController: (req, res) => res.status(200).end(),
  cambiarEstadoProductoController: (req, res) => res.status(200).end(),
  eliminarProductoController: (req, res) => res.status(200).json({ handler: 'delete-product' }),
  productosSinVentasController: (req, res) => res.status(200).end(),
  existenciasBajasController: (req, res) => res.status(200).end(),
  ajustarExistenciaController: (req, res) => res.status(200).end(),
  listarMovimientosController: (req, res) => res.status(200).end(),
  comportamientoProductoController: (req, res) => res.status(200).end(),
  catalogoController: (req, res) => res.status(200).end(),
}));

jest.mock('../src/modules/clientes/clientes.controller', () => ({
  crearClienteController: (req, res) => res.status(200).end(),
  listarClientesController: (req, res) => res.status(200).end(),
  buscarClientesController: (req, res) => res.status(200).end(),
  obtenerClienteController: (req, res) => res.status(200).end(),
  editarClienteController: (req, res) => res.status(200).end(),
  eliminarClienteController: (req, res) => res.status(200).json({ handler: 'delete-client' }),
  cambiarEstadoClienteController: (req, res) => res.status(200).end(),
}));

jest.mock('../src/modules/proveedores/proveedores.controller', () => ({
  crearProveedorController: (req, res) => res.status(200).end(),
  listarProveedoresController: (req, res) => res.status(200).end(),
  buscarProveedoresController: (req, res) => res.status(200).end(),
  obtenerProveedorController: (req, res) => res.status(200).end(),
  editarProveedorController: (req, res) => res.status(200).end(),
  cambiarEstadoProveedorController: (req, res) => res.status(200).json({ handler: 'change-supplier-state' }),
  eliminarProveedorController: (req, res) => res.status(200).json({ handler: 'delete-supplier' }),
}));

const express = require('express');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const usuariosRoutes = require('../src/modules/usuarios/usuarios.routes');
const categoriasRoutes = require('../src/modules/categorias/categorias.routes');
const productosRoutes = require('../src/modules/productos/productos.routes');
const clientesRoutes = require('../src/modules/clientes/clientes.routes');
const proveedoresRoutes = require('../src/modules/proveedores/proveedores.routes');

const app = express();
app.use(express.json());
app.use(
  usuariosRoutes,
  categoriasRoutes,
  productosRoutes,
  clientesRoutes,
  proveedoresRoutes
);

function authHeader(permisos = []) {
  const token = jwt.sign(
    { id: 7, correo: 'test@example.com', rol: 'Administrador', permisos },
    process.env.JWT_SECRET
  );
  return `Bearer ${token}`;
}

describe('Rutas auditadas de Specs 002, 004, 005, 006 y 008', () => {
  test.each([
    ['get', '/usuarios/me', 'get-profile'],
    ['put', '/usuarios/me', 'put-profile'],
  ])('%s %s llega al controlador de perfil propio', async (method, path, handler) => {
    const response = await request(app)
      [method](path)
      .set('Authorization', authHeader());

    expect(response.status).toBe(200);
    expect(response.body.handler).toBe(handler);
  });

  test('PATCH /categorias/:id ejecuta la actualización parcial', async () => {
    const response = await request(app)
      .patch('/categorias/3')
      .set('Authorization', authHeader(['categorias_editar']))
      .send({ descripcion: 'Actualizada' });

    expect(response.status).toBe(200);
    expect(response.body.handler).toBe('patch-category');
  });

  test.each([
    ['/productos/3', ['productos_eliminar'], 'delete-product'],
    ['/clientes/3', ['clientes_eliminar'], 'delete-client'],
    ['/proveedores/3', ['proveedores_eliminar'], 'delete-supplier'],
  ])('DELETE %s acepta el permiso específico de eliminación', async (path, permisos, handler) => {
    const response = await request(app)
      .delete(path)
      .set('Authorization', authHeader(permisos));

    expect(response.status).toBe(200);
    expect(response.body.handler).toBe(handler);
  });

  test('PATCH /proveedores/:id/estado exige permiso de estado', async () => {
    const denied = await request(app)
      .patch('/proveedores/3/estado')
      .set('Authorization', authHeader(['proveedores_editar']))
      .send({ estado: 'activo' });

    const allowed = await request(app)
      .patch('/proveedores/3/estado')
      .set('Authorization', authHeader(['proveedores_estado']))
      .send({ estado: 'activo' });

    expect(denied.status).toBe(403);
    expect(allowed.status).toBe(200);
    expect(allowed.body.handler).toBe('change-supplier-state');
  });
});
