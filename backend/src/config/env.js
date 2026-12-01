/**
 * Carga y valida variables de entorno con dotenv.
 * Valida que las variables requeridas estén definidas al iniciar la aplicación.
 * Exporta las variables tipadas para uso en el backend.
 */

require('dotenv').config();

const requeridas = [
  'PORT',
  'DB_HOST',
  'DB_PORT',
  'DB_USER',
  'DB_PASSWORD',
  'DB_NAME',
  'JWT_SECRET',
  'JWT_EXPIRES_IN',
  'CORS_ORIGIN',
];

const faltantes = requeridas.filter((v) => !process.env[v]);
if (faltantes.length > 0) {
  throw new Error(
    `Variables de entorno requeridas no definidas: ${faltantes.join(', ')}`
  );
}

module.exports = {
  PORT: parseInt(process.env.PORT, 10) || 3000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  DB_HOST: process.env.DB_HOST,
  DB_PORT: parseInt(process.env.DB_PORT, 10) || 3306,
  DB_USER: process.env.DB_USER,
  DB_PASSWORD: process.env.DB_PASSWORD,
  DB_NAME: process.env.DB_NAME,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '8h',
  CORS_ORIGIN: process.env.CORS_ORIGIN,
  SMTP_HOST: process.env.SMTP_HOST,
  SMTP_PORT: process.env.SMTP_PORT,
  SMTP_USER: process.env.SMTP_USER,
  SMTP_PASS: process.env.SMTP_PASS,
  PRODUCT_IMAGE_DIR: process.env.PRODUCT_IMAGE_DIR || './uploads/productos',
};
