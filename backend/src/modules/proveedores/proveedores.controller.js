/**
 * Controlador de Proveedores — Spec 006
 * Formato {ok, data, meta, error}. No contiene SQL ni reglas de negocio.
 */

const {
  crearProveedorService,
  listarProveedoresService,
  buscarProveedoresService,
  obtenerProveedorService,
  editarProveedorService,
  cambiarEstadoProveedorService,
  eliminarProveedorService,
} = require('./proveedores.service');

const { success, created, error } = require('../../utils/response');

async function crearProveedorController(req, res, next) {
  try {
    const resultado = await crearProveedorService(req.body, req.usuario && req.usuario.id);
    return created(res, resultado, null, 201);
  } catch (err) {
    next(err);
  }
}

async function listarProveedoresController(req, res, next) {
  try {
    const resultado = await listarProveedoresService({
      page: req.query.page,
      limit: req.query.limit,
      estado: req.query.estado,
      q: req.query.q,
    });
    return success(res, resultado.data, resultado.meta);
  } catch (err) {
    next(err);
  }
}

async function buscarProveedoresController(req, res, next) {
  try {
    const resultado = await buscarProveedoresService({
      page: req.query.page,
      limit: req.query.limit,
      estado: req.query.estado,
      q: req.query.q,
    });
    return success(res, resultado.data, resultado.meta);
  } catch (err) {
    next(err);
  }
}

async function obtenerProveedorController(req, res, next) {
  try {
    const proveedor = await obtenerProveedorService(parseInt(req.params.id, 10));
    return success(res, proveedor);
  } catch (err) {
    next(err);
  }
}

async function editarProveedorController(req, res, next) {
  try {
    const resultado = await editarProveedorService(
      parseInt(req.params.id, 10),
      req.body,
      req.usuario && req.usuario.id
    );
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

async function cambiarEstadoProveedorController(req, res, next) {
  try {
    const resultado = await cambiarEstadoProveedorService(
      parseInt(req.params.id, 10),
      req.body.estado,
      req.usuario && req.usuario.id
    );
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

async function eliminarProveedorController(req, res, next) {
  try {
    const resultado = await eliminarProveedorService(
      parseInt(req.params.id, 10),
      req.usuario && req.usuario.id
    );
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  crearProveedorController,
  listarProveedoresController,
  buscarProveedoresController,
  obtenerProveedorController,
  editarProveedorController,
  cambiarEstadoProveedorController,
  eliminarProveedorController,
};
