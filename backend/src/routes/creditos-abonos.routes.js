const express = require('express');
const repository = require('../repositories/creditos-abonos.repository');
const rolesRepository = require('../repositories/roles.repository');
const { crearServicioCreditosAbonos } = require('../services/creditos-abonos.service');
const crearControlador = require('../controllers/creditos-abonos.controller');
const crearAutenticar = require('../middlewares/autenticar.middleware');
const crearRequerirRol = require('../middlewares/requerir-rol.middleware');
const validarCampos = require('../middlewares/validar-campos.middleware');
const validadores = require('../middlewares/creditos-abonos.validator');
const { errorPendiente } = require('../services/creditos-abonos.service');

function crearRutasCreditosAbonos(dependencias = {}) {
  const repositorio = dependencias.repository || repository;
  const repositorioRoles = dependencias.rolesRepository || rolesRepository;
  const servicio = dependencias.service || crearServicioCreditosAbonos(repositorio);
  const controlador = crearControlador(servicio);
  const router = express.Router();
  const autenticar = crearAutenticar(dependencias.jwtSecret);
  const lecturaBodega = crearRequerirRol(
    repositorioRoles,
    ['Administrador', 'Vendedor']
  );
  const soloAdministrador = crearRequerirRol(
    repositorioRoles,
    ['Administrador']
  );

  function limitarAlcanceVendedor(operacion, pendiente) {
    return async (req, res, next) => {
      try {
        const esVendedor = await repositorioRoles.tieneRol(
          req.usuario.id,
          ['Vendedor']
        );
        if (esVendedor) {
          return next(errorPendiente(operacion, [pendiente]));
        }
        return next();
      } catch (error) {
        return next(error);
      }
    };
  }

  const alcanceCreditos = limitarAlcanceVendedor(
    'visibilidad_creditos_vendedor',
    'Clientes.id_vendedor_asignado no existe para limitar la cartera'
  );
  const alcanceAbonos = limitarAlcanceVendedor(
    'visibilidad_abonos_vendedor',
    'Clientes.id_vendedor_asignado no existe para limitar la cartera'
  );

  router.get(
    '/creditos',
    autenticar,
    lecturaBodega,
    alcanceCreditos,
    validadores.validarFiltrosCreditos,
    validarCampos,
    controlador.listarCreditos
  );
  router.post(
    '/creditos',
    autenticar,
    soloAdministrador,
    validadores.validarCrearCredito,
    validarCampos,
    controlador.crearCredito
  );
  router.get(
    '/clientes/me/creditos',
    autenticar,
    validadores.validarCreditosPropios,
    validarCampos,
    controlador.listarCreditosPropios
  );
  router.get(
    '/creditos/por-vencer',
    autenticar,
    lecturaBodega,
    alcanceCreditos,
    validadores.validarDiasVencimiento,
    validarCampos,
    controlador.listarCreditosPorVencer
  );
  router.get(
    '/creditos/:id',
    autenticar,
    lecturaBodega,
    alcanceCreditos,
    validadores.validarIdCredito,
    validarCampos,
    controlador.obtenerCredito
  );
  router.patch(
    '/creditos/:id/estado',
    autenticar,
    soloAdministrador,
    validadores.validarCambioEstado,
    validarCampos,
    controlador.cambiarEstadoCredito
  );
  router.patch(
    '/creditos/:id/anulacion',
    autenticar,
    soloAdministrador,
    validadores.validarAnularCredito,
    validarCampos,
    controlador.anularCredito
  );
  router.post(
    '/creditos/:id/recordatorio',
    autenticar,
    lecturaBodega,
    alcanceCreditos,
    validadores.validarIdCredito,
    validarCampos,
    controlador.enviarRecordatorio
  );

  router.post(
    '/pedidos/:id/abonos',
    autenticar,
    lecturaBodega,
    validadores.validarRegistrarAbono,
    validarCampos,
    controlador.registrarAbono
  );
  router.post(
    '/clientes/me/pedidos/:id/abonos',
    autenticar,
    validadores.validarRegistrarAbono,
    validarCampos,
    controlador.registrarAbonoPropio
  );
  router.get(
    '/abonos',
    autenticar,
    lecturaBodega,
    alcanceAbonos,
    validadores.validarFiltrosAbonos,
    validarCampos,
    controlador.listarAbonos
  );
  router.get(
    '/clientes/me/abonos',
    autenticar,
    validadores.validarAbonosPropios,
    validarCampos,
    controlador.listarAbonosPropios
  );
  router.get(
    '/abonos/:id',
    autenticar,
    lecturaBodega,
    alcanceAbonos,
    validadores.validarIdAbono,
    validarCampos,
    controlador.obtenerAbono
  );
  router.patch(
    '/abonos/:id/verificacion',
    autenticar,
    soloAdministrador,
    validadores.validarVerificacionAbono,
    validarCampos,
    controlador.verificarAbono
  );
  router.patch(
    '/abonos/:id/anulacion',
    autenticar,
    soloAdministrador,
    validadores.validarAnularAbono,
    validarCampos,
    controlador.anularAbono
  );
  router.get(
    '/abonos/:id/pdf',
    autenticar,
    lecturaBodega,
    alcanceAbonos,
    validadores.validarIdAbono,
    validarCampos,
    controlador.generarPdfAbono
  );

  return router;
}

module.exports = crearRutasCreditosAbonos();
module.exports.crearRutasCreditosAbonos = crearRutasCreditosAbonos;
