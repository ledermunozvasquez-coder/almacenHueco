/**
 * Middleware de autenticación JWT para el contrato de la Spec 003.
 * Usa únicamente JWT_SECRET como secreto y no acepta credenciales inseguras.
 *
 * Cambio mínimo para Spec 003 (RF-ACC-03): se adiciona una lista de tokens
 * revocados (logout) en memoria. Al cerrar sesión, el token se agrega a esta
 * lista y authenticateToken rechaza las peticiones que lo presenten con 401.
 * Alcance del despliegue de un solo servidor (monolito); una revocación
 * persistente requiere una tabla de tokens revocados (pendiente de esquema).
 */

require('dotenv').config();

const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { error } = require('../utils/response');

const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret && process.env.NODE_ENV !== 'test') {
  throw new Error(
    'Configuración inválida: la variable de entorno JWT_SECRET es obligatoria.'
  );
}

// Revocation identifiers are hashes so raw bearer credentials are not retained.
const tokensRevocados = new Set();

function identificadorToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Invalida un token en el servidor (cierre de sesión).
 * @param {string} token - Token Bearer completo sin la palabra "Bearer ".
 */
function revocarToken(token) {
  if (token) tokensRevocados.add(identificadorToken(token));
}

function estaRevocado(token) {
  return Boolean(token) && tokensRevocados.has(identificadorToken(token));
}

function authenticateToken(req, res, next) {
  if (!jwtSecret) {
    return error(
      res,
      500,
      'JWT_CONFIG_ERROR',
      'Configuración inválida: JWT_SECRET no está configurado'
    );
  }

  const authHeader = req.headers && req.headers.authorization;
  const match = typeof authHeader === 'string'
    ? authHeader.match(/^Bearer\s+(.+)$/i)
    : null;
  const token = match ? match[1].trim() : null;

  if (!token) {
    return error(
      res,
      401,
      'TOKEN_REQUIRED',
      'Se requiere token de autenticación'
    );
  }

  try {
    const decoded = jwt.verify(token, jwtSecret);
    if (estaRevocado(token)) {
      return error(
        res,
        401,
        'TOKEN_REVOKED',
        'La sesión ha sido cerrada (token revocado)'
      );
    }
    req.usuario = {
      id: decoded.id,
      correo: decoded.correo,
      rol: decoded.rol,
      permisos: decoded.permisos,
    };
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return error(
        res,
        401,
        'TOKEN_EXPIRED',
        'El token de autenticación ha expirado'
      );
    }
    if (err.name === 'JsonWebTokenError') {
      return error(
        res,
        401,
        'TOKEN_INVALID',
        'Token de autenticación inválido'
      );
    }
    return error(
      res,
      401,
      'TOKEN_REQUIRED',
      'Sesión no válida'
    );
  }
}

module.exports = { authenticateToken, revocarToken, estaRevocado, tokensRevocados };
