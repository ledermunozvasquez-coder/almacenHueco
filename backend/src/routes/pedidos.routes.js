const express = require('express');
const pedidosRepository = require('../repositories/pedidos.repository');
const rolesRepository = require('../repositories/roles.repository');
const { crearServicioPedidos } = require('../services/pedidos.service');
const crearControladorPedidos = require('../controllers/pedidos.controller');
const crearAutenticar = require('../middlewares/autenticar.middleware');
const crearRequerirRol = require('../middlewares/requerir-rol.middleware');
const validarCampos = require('../middlewares/validar-campos.middleware');
const validadores = require('../middlewares/pedidos.validator');

function crearRutasPedidos(dependencias = {}) {
  const repositorio = dependencias.repository || pedidosRepository;
  const repositorioRoles = dependencias.rolesRepository || rolesRepository;
  const servicio = dependencias.service || crearServicioPedidos(repositorio);
  const controlador = crearControladorPedidos(servicio);
  const router = express.Router();
  const autenticar = crearAutenticar(dependencias.jwtSecret);
  const rolesBodega = crearRequerirRol(
    repositorioRoles,
    ['Administrador', 'Vendedor']
  );
  const soloAdministrador = crearRequerirRol(
    repositorioRoles,
    ['Administrador']
  );

  router.get(
    '/reportes/pedidos',
    autenticar,
    soloAdministrador,
    validadores.validarReporte,
    validarCampos,
    controlador.generarReporte
  );
  router.post(
    '/clientes/me/pedidos',
    autenticar,
    validadores.validarCrearPropio,
    validarCampos,
    controlador.crearPropio
  );
  router.get(
    '/clientes/me/pedidos',
    autenticar,
    validadores.validarPaginacionPropia,
    validarCampos,
    controlador.listarPropios
  );
  router.get(
    '/pedidos/por-vencer',
    autenticar,
    rolesBodega,
    validadores.validarPorVencer,
    validarCampos,
    controlador.listarPorVencer
  );
  router.get(
    '/pedidos',
    autenticar,
    rolesBodega,
    validadores.validarListar,
    validarCampos,
    controlador.listar
  );
  router.post(
    '/pedidos',
    autenticar,
    rolesBodega,
    validadores.validarCrear,
    validarCampos,
    controlador.crear
  );
  router.post(
    '/pedidos/:id/productos',
    autenticar,
    rolesBodega,
    validadores.validarAgregarProducto,
    validarCampos,
    controlador.agregarProducto
  );
  router.delete(
    '/pedidos/:id/productos/:idProducto',
    autenticar,
    rolesBodega,
    validadores.validarQuitarProducto,
    validarCampos,
    controlador.quitarProducto
  );
  router.patch(
    '/pedidos/:id/estado',
    autenticar,
    rolesBodega,
    validadores.validarCambioEstado,
    validarCampos,
    controlador.cambiarEstado
  );
  router.patch(
    '/pedidos/:id/anulacion',
    autenticar,
    rolesBodega,
    validadores.validarAnular,
    validarCampos,
    controlador.anular
  );
  router.get(
    '/pedidos/:id/pdf',
    autenticar,
    rolesBodega,
    validadores.validarIdPedido,
    validarCampos,
    controlador.generarPdf
  );
  router.patch(
    '/pedidos/:id/envio',
    autenticar,
    rolesBodega,
    validadores.validarEnvio,
    validarCampos,
    controlador.enviar
  );
  router.get(
    '/pedidos/:id',
    autenticar,
    rolesBodega,
    validadores.validarIdPedido,
    validarCampos,
    controlador.obtener
  );

  return router;
}

module.exports = crearRutasPedidos();
module.exports.crearRutasPedidos = crearRutasPedidos;
