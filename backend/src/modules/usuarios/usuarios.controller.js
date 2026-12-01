/**
 * Controlador de Usuarios — Spec 002
 * Recepción de solicitudes y respuestas con formato {ok, data, meta, error}.
 * No contiene SQL ni reglas de negocio.
 */

const {
  crearUsuarioService,
  listarUsuariosService,
  obtenerUsuarioService,
  editarUsuarioService,
  editarMiPerfilService,
  cambiarEstadoUsuarioService,
  eliminarUsuarioService,
} = require('./usuarios.service');

const { success, created } = require('../../utils/response');
const { generarReporteUsuarios } = require('./usuarios.reportes.service');

async function crearUsuarioController(req, res, next) {
  try {
    const resultado = await crearUsuarioService(req.body, req.usuario && req.usuario.id);
    return created(res, resultado, null, 201);
  } catch (err) {
    next(err);
  }
}

async function listarUsuariosController(req, res, next) {
  try {
    const resultado = await listarUsuariosService({
      page: req.query.page,
      limit: req.query.limit,
      rol: req.query.rol,
      estado: req.query.estado,
      q: req.query.q,
    });
    return success(res, resultado.data, resultado.meta);
  } catch (err) {
    next(err);
  }
}

async function obtenerUsuarioController(req, res, next) {
  try {
    const usuario = await obtenerUsuarioService(parseInt(req.params.id, 10));
    return success(res, usuario);
  } catch (err) {
    next(err);
  }
}

async function editarUsuarioController(req, res, next) {
  try {
    const resultado = await editarUsuarioService(
      parseInt(req.params.id, 10),
      req.body,
      req.usuario && req.usuario.id
    );
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

async function cambiarEstadoUsuarioController(req, res, next) {
  try {
    const resultado = await cambiarEstadoUsuarioService(
      parseInt(req.params.id, 10),
      req.body.estado,
      req.usuario && req.usuario.id
    );
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

async function eliminarUsuarioController(req, res, next) {
  try {
    const resultado = await eliminarUsuarioService(
      parseInt(req.params.id, 10),
      req.usuario && req.usuario.id
    );
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

async function obtenerMiPerfilController(req, res, next) {
  try {
    const usuario = await obtenerUsuarioService(req.usuario.id);
    return success(res, usuario);
  } catch (err) {
    next(err);
  }
}

async function editarMiPerfilController(req, res, next) {
  try {
    const resultado = await editarMiPerfilService(req.usuario.id, req.body);
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

async function reporteUsuariosController(req, res, next) {
  try {
    const reporte = await generarReporteUsuarios({
      rol: req.query.rol,
      estado: req.query.estado,
      formato: req.query.formato,
    });
    res.setHeader('Content-Type', reporte.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${reporte.filename}"`);
    return res.status(200).send(reporte.buffer);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  crearUsuarioController,
  listarUsuariosController,
  obtenerUsuarioController,
  editarUsuarioController,
  cambiarEstadoUsuarioController,
  eliminarUsuarioController,
  obtenerMiPerfilController,
  editarMiPerfilController,
  reporteUsuariosController,
};
