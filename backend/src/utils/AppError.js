/**
 * Clase de error propia que extiende Error.
 * Agrega estadoHttp, codigo, detalles y esOperacional.
 * Incluye métodos estáticos de fábrica para crear errores comunes.
 */

class AppError extends Error {
  constructor({
    mensaje,
    estadoHttp = 500,
    codigo = 'INTERNAL_SERVER_ERROR',
    detalles = null,
    esOperacional = true,
  } = {}) {
    super(mensaje);
    this.name = this.constructor.name;
    this.estadoHttp = estadoHttp;
    this.codigo = codigo;
    this.detalles = detalles;
    this.esOperacional = esOperacional;
    Error.captureStackTrace(this, this.constructor);
  }

  static validacion({ mensaje, detalles } = {}) {
    return new AppError({
      mensaje: mensaje || 'Error de validación',
      estadoHttp: 422,
      codigo: 'VALIDATION_ERROR',
      detalles,
    });
  }

  static noEncontrado({ mensaje, detalles } = {}) {
    return new AppError({
      mensaje: mensaje || 'Recurso no encontrado',
      estadoHttp: 404,
      codigo: 'NOT_FOUND',
      detalles,
    });
  }

  static conflicto({ mensaje, detalles } = {}) {
    return new AppError({
      mensaje: mensaje || 'Conflicto en el recurso',
      estadoHttp: 409,
      codigo: 'CONFLICT',
      detalles,
    });
  }

  static noAutorizado({ mensaje, detalles } = {}) {
    return new AppError({
      mensaje: mensaje || 'No autorizado',
      estadoHttp: 401,
      codigo: 'UNAUTHORIZED',
      detalles,
    });
  }

  static prohibido({ mensaje, detalles } = {}) {
    return new AppError({
      mensaje: mensaje || 'Acceso denegado',
      estadoHttp: 403,
      codigo: 'FORBIDDEN',
      detalles,
    });
  }

  static baseDatos({ mensaje, detalles } = {}) {
    return new AppError({
      mensaje: mensaje || 'Error de base de datos',
      estadoHttp: 500,
      codigo: 'DATABASE_ERROR',
      detalles,
    });
  }

  aJSON() {
    return {
      codigo: this.codigo,
      mensaje: this.message,
      detalles: this.detalles,
    };
  }
}

module.exports = { AppError };
