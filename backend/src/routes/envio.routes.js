const express = require('express');
const crearAutenticar = require('../middlewares/autenticar.middleware');
const crearRequerirRol = require('../middlewares/requerir-rol.middleware');
const validarCampos = require('../middlewares/validar-campos.middleware');
const validadores = require('../middlewares/envio.validator');

function crearRutasEnvio(dependencias = {}) {
  const repositorio = dependencias.repositorio || null;
  const { crearServicioEnvio } = require('../services/envio.service');
  const servicio = crearServicioEnvio({ repositorio });
  const crearControladorEnvio = require('../controllers/envio.controller');
  const controlador = crearControladorEnvio(servicio);

  const router = express.Router();
  const autenticar = crearAutenticar(dependencias.jwtSecret);
  const bodega = crearRequerirRol(repositorio, ['Administrador', 'Vendedor']);
  const proteger = [autenticar, bodega];

  router.get(
    '/envio/geocodificar',
    ...proteger,
    validadores.validarGeocodificar,
    validarCampos,
    controlador.geocodificar
  );

  router.get(
    '/envio/cotizar',
    ...proteger,
    validadores.validarCotizar,
    validarCampos,
    controlador.cotizar
  );

  router.get(
    '/envio/cotizaciones',
    ...proteger,
    validadores.validarListarCotizaciones,
    validarCampos,
    controlador.listarCotizaciones
  );

  return router;
}

module.exports = crearRutasEnvio();
module.exports.crearRutasEnvio = crearRutasEnvio;
