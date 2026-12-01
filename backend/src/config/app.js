/**
 * Configuración de la aplicación Express.
 * Registra middlewares globales y exporta la instancia app.
 * El montaje de rutas específicas de cada recurso se hace desde index.js
 * o desde el archivo que ensamble la aplicación.
 */

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const env = require('./env');

const app = express();

// Configuración de CORS restringida a orígenes permitidos
const corsOptions = {
  origin: env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(helmet());
app.use(cors(corsOptions));

// Morgan solo en entornos no de prueba
if (env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/api/v1/health', (req, res) => {
  res.status(200).json({
    ok: true,
    data: { status: 'ok', service: 'backend' },
    meta: null,
    error: null,
  });
});

module.exports = app;
