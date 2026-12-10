
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const entorno = require('./entorno');
const apiRoutes = require('../routes');
const ErrorAplicacion = require('../utils/error-aplicacion');
const manejarErrores = require('../middlewares/manejar-errores.middleware');

const app = express();

// Configuración general
app.disable('x-powered-by');

app.use(helmet());

app.use(cors({
  origin: entorno.corsOrigins.length > 0
    ? entorno.corsOrigins
    : false,
}));

app.use(express.json({ limit: '1mb' }));

// La búsqueda `q` debe ser un solo texto; repetida llega como arreglo u objeto.
app.use((req, res, next) => {
  if (req.query.q !== undefined && typeof req.query.q !== 'string') {
    return next(new ErrorAplicacion('El parámetro q debe ser un texto', {
      statusCode: 422,
      code: 'VALIDACION_FALLIDA',
    }));
  }
  return next();
});

// Rutas principales de la API
app.use('/api/v1', apiRoutes);

// Manejo de rutas inexistentes
app.use((req, res, next) => {
  next(new ErrorAplicacion('Ruta no encontrada', {
    statusCode: 404,
    code: 'RUTA_NO_ENCONTRADA',
  }));
});

// Middleware centralizado de errores
app.use(manejarErrores);

module.exports = app;
