const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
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
// app.use('/api/v1/pedidos', require('./modules/pedidos/pedidos.routes'));
// app.use('/api/v1/creditos', require('./modules/creditos-abonos/creditos.routes'));
// app.use('/api/v1/abonos', require('./modules/creditos-abonos/abonos.routes'));
// app.use('/api/v1/ventas', require('./modules/ventas/ventas.routes'));
// app.use('/api/v1/indicadores', require('./modules/desempeno/indicadores.routes'));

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
