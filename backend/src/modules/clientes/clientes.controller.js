/**
 * Controlador de Clientes — Spec 008
 * Formato {ok, data, meta, error}. No contiene SQL ni reglas de negocio.
 */

const {
  crearClienteService,
  listarClientesService,
  buscarClientesService,
  obtenerClienteService,
  editarClienteService,
  eliminarClienteService,
  cambiarEstadoClienteService,
} = require('./clientes.service');

const { success, created, error } = require('../../utils/response');

async function crearClienteController(req, res, next) {
  try {
    const resultado = await crearClienteService(req.body, req.usuario && req.usuario.id);
    return created(res, resultado, null, 201);
  } catch (err) {
    next(err);
  }
}

async function listarClientesController(req, res, next) {
  try {
    const resultado = await listarClientesService({
      page: req.query.page,
      limit: req.query.limit,
      tipo: req.query.tipo,
      estado: req.query.estado,
      q: req.query.q,
    });
    return success(res, resultado.data, resultado.meta);
  } catch (err) {
    next(err);
  }
}

async function buscarClientesController(req, res, next) {
  try {
    const resultado = await buscarClientesService({
      page: req.query.page,
      limit: req.query.limit,
      tipo: req.query.tipo,
      estado: req.query.estado,
      q: req.query.q,
    });
    return success(res, resultado.data, resultado.meta);
  } catch (err) {
    next(err);
  }
}

async function obtenerClienteController(req, res, next) {
  try {
    const cliente = await obtenerClienteService(parseInt(req.params.id, 10));
    return success(res, cliente);
  } catch (err) {
    next(err);
  }
}

async function editarClienteController(req, res, next) {
  try {
    const resultado = await editarClienteService(
      parseInt(req.params.id, 10),
      req.body,
      req.usuario && req.usuario.id
    );
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

async function eliminarClienteController(req, res, next) {
  try {
    const resultado = await eliminarClienteService(
      parseInt(req.params.id, 10),
      req.usuario && req.usuario.id
    );
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

async function cambiarEstadoClienteController(req, res, next) {
  try {
    const resultado = await cambiarEstadoClienteService(
      parseInt(req.params.id, 10),
      req.body.estado,
      req.usuario && req.usuario.id
    );
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  crearClienteController,
  listarClientesController,
  buscarClientesController,
  obtenerClienteController,
  editarClienteController,
  eliminarClienteController,
  cambiarEstadoClienteController,
};
