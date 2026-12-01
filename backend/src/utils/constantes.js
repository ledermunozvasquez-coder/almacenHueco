/**
 * Constantes congeladas del sistema: estados, límites, nombres de tablas.
 * Object.freeze evita mutación en runtime.
 */

const CONSTANTES = Object.freeze({
  ESTADOS: Object.freeze({
    ACTIVO: 'activo',
    INACTIVO: 'inactivo',
  }),
  ESTADOS_USUARIO: Object.freeze({
    ACTIVO: 'activo',
    INACTIVO: 'inactivo',
  }),
  ROLES_BASE: Object.freeze({
    ADMINISTRADOR: 'Administrador',
    VENDEDOR: 'Vendedor',
    CLIENTE: 'Cliente',
  }),
  PAGINACION: Object.freeze({
    PAGINA_PREDETERMINADA: 1,
    LIMITE_PREDETERMINADO: 10,
    LIMITE_MAXIMO: 100,
  }),
  TABLAS: Object.freeze({
    ROL: 'rol',
    PERMISO: 'permiso',
    ROL_PERMISO: 'rol_permiso',
    USUARIO: 'usuario',
    HISTORIAL_CAMBIOS: 'historial_cambios',
  }),
  LONGITUD: Object.freeze({
    NOMBRE_MIN: 3,
    NOMBRE_MAX: 40,
    DESCRIPCION_MIN: 5,
    DESCRIPCION_MAX: 150,
  }),
});

module.exports = { CONSTANTES };
