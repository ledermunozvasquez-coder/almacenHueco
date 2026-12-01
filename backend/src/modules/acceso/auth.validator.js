/**
 * Validadores de acceso — Spec 003.
 */

const { body } = require('express-validator');

const validarLogin = [
  body('correo').isEmail().withMessage('Correo inválido'),
  body('password').notEmpty().withMessage('Contraseña requerida'),
];

const validarRecuperar = [
  body('correo').isEmail().withMessage('Correo inválido'),
];

const validarRestablecer = [
  body('token').notEmpty().withMessage('Token requerido'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Contraseña mínima 8 caracteres')
    .matches(/[A-Z]/).withMessage('Requiere una mayúscula')
    .matches(/[a-z]/).withMessage('Requiere una minúscula')
    .matches(/[!@#$%^&*(),.?":{}|<>]/).withMessage('Requiere un signo de puntuación'),
  body('confirmacion').notEmpty().withMessage('Confirme la contraseña'),
];

const validarRegistro = [
  body('tipo_documento').isIn(['CC', 'CE', 'NIT', 'PAS']).withMessage('Tipo de documento inválido'),
  body('numero_documento').trim().isLength({ min: 5, max: 15 }).withMessage('Documento obligatorio (5-15)'),
  body('nombre').trim().isLength({ min: 2, max: 50 }).withMessage('Nombre obligatorio'),
  body('apellido').trim().isLength({ min: 2, max: 50 }).withMessage('Apellido obligatorio'),
  body('correo').isEmail().withMessage('Correo inválido'),
  body('telefono').optional().trim().isLength({ max: 10 }),
  body('direccion').optional().trim().isLength({ max: 120 }),
  body('ciudad').optional().trim().isLength({ max: 60 }),
  body('contrasena')
    .isLength({ min: 8 })
    .matches(/[A-Z]/)
    .matches(/[a-z]/)
    .matches(/[!@#$%^&*(),.?":{}|<>]/),
  body('acepta_tratamiento_datos').isBoolean().withMessage('Autorización de datos requerida'),
];

module.exports = {
  validarLogin,
  validarRecuperar,
  validarRestablecer,
  validarRegistro,
};
