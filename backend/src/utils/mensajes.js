/**
 * Catálogo centralizado de mensajes para el usuario final.
 * Algunos mensajes son funciones plantilla que reciben parámetros.
 */

const MENSAJES = Object.freeze({
  EXITO: 'Operación exitosa',
  CREADO: 'Registro creado correctamente',
  ACTUALIZADO: 'Registro actualizado correctamente',
  ELIMINADO: 'Registro eliminado correctamente',
  NO_ENCONTRADO: 'Recurso no encontrado',
  NO_AUTORIZADO: 'No autorizado',
  PROHIBIDO: 'Acceso denegado: permiso insuficiente',
  VALIDACION: 'Error de validación en los campos',
  DUPLICADO: 'Ya existe un registro con ese valor único',
  ERROR_INTERNO: 'Error interno del servidor',
  ROL_CREADO: 'Rol creado correctamente',
  ROL_EDITADO: 'Se ha editado el rol correctamente',
  ROL_ELIMINADO: 'Se ha eliminado correctamente el rol',
  ROL_DUPLICADO: 'Ya existe un rol con ese nombre',
  ROL_NO_ENCONTRADO: 'Rol no encontrado',
  ROL_CON_USUARIOS: 'No se puede eliminar el rol: tiene usuarios asociados',
  ULTIMO_PERMISO: 'No se puede retirar el último permiso del rol',
  PERMISO_REQUERIDO: 'Se requiere al menos un permiso',
  TOKEN_REQUERIDO: 'Se requiere token de autenticación',
  TOKEN_EXPIRADO: 'El token de autenticación ha expirado',
  TOKEN_INVALIDO: 'Token de autenticación inválido',
  SESION_CERRADA: 'Se ha cerrado la sesión correctamente',
});

/**
 * Mensaje plantilla para errores de campo.
 * @param {string} campo - Nombre del campo
 * @param {string} motivo - Motivo del error
 * @returns {string}
 */
function campoInvalido(campo, motivo) {
  return `El campo "${campo}" es inválido: ${motivo}`;
}

/**
 * Mensaje plantilla para campo obligatorio.
 * @param {string} campo - Nombre del campo
 * @returns {string}
 */
function campoObligatorio(campo) {
  return `El campo "${campo}" es obligatorio`;
}

module.exports = { MENSAJES, campoInvalido, campoObligatorio };
