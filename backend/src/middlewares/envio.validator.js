const { query, body, param } = require('express-validator');

function validarObjeto(campos) {
  return body().custom((valor) => (
    valor
    && typeof valor === 'object'
    && !Array.isArray(valor)
    && Object.keys(valor).every((campo) => campos.includes(campo))
  )).withMessage('La solicitud contiene campos no permitidos');
}

const validarGeocodificar = [
  query('direccion').trim().isLength({ min: 3, max: 200 })
    .withMessage('La direccion debe tener entre 3 y 200 caracteres'),
];

const validarCotizar = [
  query('origen').trim().isLength({ min: 3, max: 200 })
    .withMessage('El origen debe tener entre 3 y 200 caracteres'),
  query('destino').trim().isLength({ min: 3, max: 200 })
    .withMessage('El destino debe tener entre 3 y 200 caracteres'),
];

const validarListarCotizaciones = [
  query('page').optional().isInt({ min: 1 })
    .withMessage('La pagina debe ser un entero positivo'),
  query('limit').optional().isInt({ min: 1, max: 100 })
    .withMessage('El limite debe estar entre 1 y 100'),
];

const validarRegistrarEnvio = [
  param('id').isInt({ min: 1 })
    .withMessage('El id del pedido debe ser un entero positivo'),
  validarObjeto([
    'origen', 'destino', 'lat_origen', 'lng_origen',
    'lat_destino', 'lng_destino', 'distancia_km', 'tiempo_min',
    'costo_flete', 'transportadora', 'numero_guia',
  ]),
  body('origen').trim().isLength({ min: 3, max: 200 })
    .withMessage('El origen debe tener entre 3 y 200 caracteres'),
  body('destino').trim().isLength({ min: 3, max: 200 })
    .withMessage('El destino debe tener entre 3 y 200 caracteres'),
  body('lat_origen').isDecimal()
    .withMessage('La latitud de origen debe ser un decimal valido'),
  body('lng_origen').isDecimal()
    .withMessage('La longitud de origen debe ser un decimal valido'),
  body('lat_destino').isDecimal()
    .withMessage('La latitud de destino debe ser un decimal valido'),
  body('lng_destino').isDecimal()
    .withMessage('La longitud de destino debe ser un decimal valido'),
  body('distancia_km').isFloat({ min: 0 })
    .withMessage('La distancia debe ser un numero no negativo'),
  body('tiempo_min').isInt({ min: 0 })
    .withMessage('El tiempo debe ser un entero no negativo'),
  body('costo_flete').isFloat({ min: 0 })
    .withMessage('El costo de flete debe ser un numero no negativo'),
  body('transportadora').trim().isLength({ min: 2, max: 60 })
    .withMessage('La transportadora debe tener entre 2 y 60 caracteres'),
  body('numero_guia').trim().isLength({ min: 2, max: 40 })
    .withMessage('El numero de guia debe tener entre 2 y 40 caracteres'),
];

module.exports = {
  validarGeocodificar,
  validarCotizar,
  validarListarCotizaciones,
  validarRegistrarEnvio,
};
