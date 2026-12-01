/**
 * Códigos de estado HTTP utilizados por la API.
 */

const CODIGOS_HTTP = Object.freeze({
  OK: 200,
  CREADO: 201,
  SIN_CONTENIDO: 204,
  PETICION_MAL_FORMADA: 400,
  NO_AUTORIZADO: 401,
  PROHIBIDO: 403,
  NO_ENCONTRADO: 404,
  CONFLICTO: 409,
  VALIDACION: 422,
  ERROR_INTERNO: 500,
});

module.exports = { CODIGOS_HTTP };
