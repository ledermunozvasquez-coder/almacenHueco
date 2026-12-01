/**
 * Controlador de Categorías — Spec 004
 * Formato {ok, data, meta, error}. No contiene SQL ni reglas de negocio.
 */

const {
  crearCategoriaService,
  listarCategoriasService,
  obtenerCategoriaService,
  editarCategoriaService,
  cambiarEstadoCategoriaService,
  eliminarCategoriaService,
  listarHistorialService,
  restaurarHistorialService,
} = require('./categorias.service');

const { success, created, error } = require('../../utils/response');

async function crearCategoriaController(req, res, next) {
  try {
    const resultado = await crearCategoriaService(
      {
        nombre: req.body.nombre,
        descripcion: req.body.descripcion,
        id_categoria_padre: req.body.id_categoria_padre,
      },
      req.usuario && req.usuario.id
    );
    return created(res, resultado, null, 201);
  } catch (err) {
    next(err);
  }
}

async function listarCategoriasController(req, res, next) {
  try {
    const resultado = await listarCategoriasService({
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

async function obtenerCategoriaController(req, res, next) {
  try {
    const categoria = await obtenerCategoriaService(parseInt(req.params.id, 10));
    return success(res, categoria);
  } catch (err) {
    next(err);
  }
}

async function editarCategoriaController(req, res, next) {
  try {
    const resultado = await editarCategoriaService(
      parseInt(req.params.id, 10),
      { nombre: req.body.nombre, descripcion: req.body.descripcion },
      req.usuario && req.usuario.id
    );
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

async function cambiarEstadoCategoriaController(req, res, next) {
  try {
    const resultado = await cambiarEstadoCategoriaService(
      parseInt(req.params.id, 10),
      req.body.estado,
      req.usuario && req.usuario.id
    );
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

async function eliminarCategoriaController(req, res, next) {
  try {
    const resultado = await eliminarCategoriaService(
      parseInt(req.params.id, 10),
      req.usuario && req.usuario.id
    );
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

async function listarHistorialController(req, res, next) {
  try {
    const historial = await listarHistorialService(parseInt(req.params.id, 10));
    return success(res, historial);
  } catch (err) {
    next(err);
  }
}

async function restaurarHistorialController(req, res, next) {
  try {
    const resultado = await restaurarHistorialService(
      parseInt(req.params.id, 10),
      parseInt(req.params.idHistorial, 10),
      req.usuario && req.usuario.id
    );
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  crearCategoriaController,
  listarCategoriasController,
  obtenerCategoriaController,
  editarCategoriaController,
  cambiarEstadoCategoriaController,
  eliminarCategoriaController,
  listarHistorialController,
  restaurarHistorialController,
};
