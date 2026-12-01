const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const entorno = require('./config/entorno');
const apiRoutes = require('./routes');
const ErrorAplicacion = require('./utils/error-aplicacion');
const manejarErrores = require('./middlewares/manejar-errores.middleware');

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({
  origin: entorno.corsOrigins.length > 0 ? entorno.corsOrigins : false,
}));
app.use(express.json({ limit: '1mb' }));

app.use('/api/v1', apiRoutes);

app.use((req, res, next) => {
  next(new ErrorAplicacion('Ruta no encontrada', {
    statusCode: 404,
    code: 'RUTA_NO_ENCONTRADA',
  }));
});

app.use(manejarErrores);

module.exports = app;
