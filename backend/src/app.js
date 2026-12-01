const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const expressStatic = require('express').static;
const { productImageDirectory } = require('./config/productImages');
const { errorHandler } = require('./middlewares/errorHandler');

const app = express();

// Configuración de CORS restringida a orígenes permitidos
const corsOptions = {
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(helmet());
app.use(cors(corsOptions));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/media/productos', expressStatic(productImageDirectory));

// Health check
app.get('/api/v1/health', (req, res) => {
  res.status(200).json({
    ok: true,
    data: { status: 'ok', service: 'almacen-el-hueco-backend' },
    meta: null,
    error: null,
  });
});

// Rutas de módulos (se agregan a medida que se implementan cada spec)
// Specs 009-012 (desarrolladas por el equipo; conservar sin cambios)
app.use('/api/v1', require('./modules/pedidos/pedidos.routes'));
app.use('/api/v1', require('./modules/creditos-abonos/creditos.routes'));
app.use('/api/v1', require('./modules/creditos-abonos/abonos.routes'));
app.use('/api/v1', require('./modules/ventas/ventas.routes'));
app.use('/api/v1', require('./modules/desempeno/indicadores.routes'));

// Specs 001-008 (implementadas en esta entrega)
// 001 Roles y permisos
app.use('/api/v1', require('./modules/roles-permisos/roles.routes'));
app.use('/api/v1', require('./modules/roles-permisos/permisos.routes'));
// 002 Gestión de usuarios
app.use('/api/v1', require('./modules/usuarios/usuarios.routes'));
// 003 Gestión de acceso (autenticación)
app.use('/api/v1', require('./modules/acceso/auth.routes'));
// 004 Categorías
app.use('/api/v1', require('./modules/categorias/categorias.routes'));
// 005 Productos e inventario
app.use('/api/v1', require('./modules/productos/productos.routes'));
// 006 Proveedores
app.use('/api/v1', require('./modules/proveedores/proveedores.routes'));
// 007 Compras
app.use('/api/v1', require('./modules/compras/compras.routes'));
// 008 Clientes
app.use('/api/v1', require('./modules/clientes/clientes.routes'));

// Middleware centralizado de manejo de errores (debe ir al final)
app.use(errorHandler);

// Ruta no encontrada
app.use((req, res) => {
  res.status(404).json({
    ok: false,
    data: null,
    meta: null,
    error: {
      code: 'NOT_FOUND',
      message: 'Ruta no encontrada',
      details: null,
    },
  });
});

module.exports = app;
