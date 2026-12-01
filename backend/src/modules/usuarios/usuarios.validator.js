/**
 * Validadores para usuarios — Spec 002.
 */

const { body, param, query } = require('express-validator');

const validarCrearUsuario = [
  body('nombre').trim().isLength({ min: 2, max: 50 }).withMessage('Nombre obligatorio (2-50)'),
  body('apellido').trim().isLength({ min: 2, max: 50 }).withMessage('Apellido obligatorio (2-50)'),
  body('tipo_documento').isIn(['CC', 'CE', 'NIT', 'PAS']).withMessage('Tipo de documento inválido'),
  body('documento').trim().isLength({ min: 5, max: 15 }).withMessage('Documento obligatorio (5-15)'),
  body('correo').isEmail().withMessage('Correo inválido'),
  body('ubicacion').optional().trim().isLength({ max: 100 }).withMessage('Ubicación demasiado larga'),
  body('celular').optional().trim().isLength({ max: 10 }).withMessage('Celular demasiado largo'),
  body('direccion').optional().trim().isLength({ max: 120 }).withMessage('Dirección demasiado larga'),
  body('id_rol').isInt({ min: 1 }).withMessage('Rol requerido'),
  body('contrasena')
    .isLength({ min: 8 })
    .withMessage('Contraseña mínima 8 caracteres')
    .matches(/[A-Z]/).withMessage('Requiere una mayúscula')
    .matches(/[a-z]/).withMessage('Requiere una minúscula')
    .matches(/[!@#$%^&*(),.?":{}|<>]/).withMessage('Requiere un signo de puntuación'),
];

const validarListarUsuarios = [
  query('page').optional().isInt({ min: 1 }).withMessage('Página inválida'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Límite inválido'),
  query('rol').optional().isInt({ min: 1 }).withMessage('ID de rol inválido'),
  query('estado').optional().isIn(['0', '1', 0, 1]).withMessage('Estado inválido'),
  query('q').optional().isString(),
];

const validarObtenerUsuario = [
  param('id').isInt({ min: 1 }).withMessage('ID de usuario inválido'),
];

const validarEditarUsuario = [
  param('id').isInt({ min: 1 }).withMessage('ID de usuario inválido'),
  body('nombre').optional().trim().isLength({ min: 2, max: 50 }),
  body('apellido').optional().trim().isLength({ min: 2, max: 50 }),
  body('tipo_documento').optional().isIn(['CC', 'CE', 'NIT', 'PAS']),
  body('documento').optional().trim().isLength({ min: 5, max: 15 }),
  body('correo').optional().isEmail(),
  body('id_rol').optional().isInt({ min: 1 }),
  body('estado').optional().isIn(['0', '1', 0, 1]),
];

const validarCambiarEstadoUsuario = [
  param('id').isInt({ min: 1 }).withMessage('ID de usuario inválido'),
  body('estado').isIn(['0', '1', 0, 1]).withMessage('Estado inválido'),
];

const validarEliminarUsuario = [
  param('id').isInt({ min: 1 }).withMessage('ID de usuario inválido'),
];

const validarEditarMiPerfil = [
  body('nombre').optional().trim().isLength({ min: 2, max: 50 }),
  body('apellido').optional().trim().isLength({ min: 2, max: 50 }),
  body('correo').optional().isEmail(),
  body('celular').optional().trim().isLength({ max: 10 }),
  body('direccion').optional().trim().isLength({ max: 120 }),
  body('contrasena')
    .optional()
    .isLength({ min: 8 })
    .matches(/[A-Z]/)
    .matches(/[a-z]/)
    .matches(/[!@#$%^&*(),.?":{}|<>]/),
];

const validarReporteUsuarios = [
  query('rol').optional().isInt({ min: 1 }).withMessage('Rol inválido'),
  query('estado').optional().isIn(['0', '1', 'true', 'false']).withMessage('Estado inválido'),
  query('formato').isIn(['pdf', 'excel']).withMessage('El formato debe ser pdf o excel'),
];

module.exports = {
  validarCrearUsuario,
  validarListarUsuarios,
  validarObtenerUsuario,
  validarEditarUsuario,
  validarCambiarEstadoUsuario,
  validarEliminarUsuario,
  validarEditarMiPerfil,
  validarReporteUsuarios,
};
