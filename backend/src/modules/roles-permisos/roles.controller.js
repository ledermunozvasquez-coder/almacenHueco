/**
 * Controlador de Roles — Spec 001
 * Recepción de solicitudes y respuestas con formato {ok, data, meta, error}.
 * No contiene SQL ni reglas de negocio.
 */

const {
  crearRolService,
  editarRolService,
  listarRolesService,
  obtenerRolService,
  cambiarEstadoRolService,
  eliminarRolService,
  asignarPermisosService,
  listarPermisosDeRolService,
  retirarPermisoService,
} = require('./roles.service');

const { success, created, error } = require('../../utils/response');

async function crearRolController(req, res, next) {
  try {
    const rol = await crearRolService({
      nombre_rol: req.body.nombre_rol,
      descripcion: req.body.descripcion,
      permisos: req.body.permisos,
      id_usuario: req.usuario && req.usuario.id,
    });
    return created(res, rol, null, 201);
  } catch (err) {
    next(err);
  }
}

async function editarRolController(req, res, next) {
  try {
    const rol = await editarRolService(parseInt(req.params.id, 10), {
      nombre_rol: req.body.nombre_rol,
      descripcion: req.body.descripcion,
      id_usuario: req.usuario && req.usuario.id,
    });
    return success(res, rol);
  } catch (err) {
    next(err);
  }
}

async function listarRolesController(req, res, next) {
  try {
    const resultado = await listarRolesService({
      page: req.query.page,
      limit: req.query.limit,
      q: req.query.q,
    });
    return success(res, resultado.data, resultado.meta);
  } catch (err) {
    next(err);
  }
}

async function obtenerRolController(req, res, next) {
  try {
    const rol = await obtenerRolService(parseInt(req.params.id, 10));
    if (!rol) {
      return error(res, 404, 'ROL_NO_ENCONTRADO', 'Rol no encontrado');
    }
    return success(res, rol);
  } catch (err) {
    next(err);
  }
}

async function cambiarEstadoRolController(req, res, next) {
  try {
    const rol = await cambiarEstadoRolService(
      parseInt(req.params.id, 10),
      req.body.estado,
      req.usuario && req.usuario.id
    );
    return success(res, rol);
  } catch (err) {
    next(err);
  }
}

async function eliminarRolController(req, res, next) {
  try {
    const resultado = await eliminarRolService(
      parseInt(req.params.id, 10),
      req.usuario && req.usuario.id
    );
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

async function asignarPermisosController(req, res, next) {
  try {
    const resultado = await asignarPermisosService(
      parseInt(req.params.id, 10),
      req.body.permisos,
      req.usuario && req.usuario.id
    );
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

async function listarPermisosDeRolController(req, res, next) {
  try {
    const resultado = await listarPermisosDeRolService(parseInt(req.params.id, 10), {
      page: req.query.page,
      limit: req.query.limit,
      q: req.query.q,
    });
    return success(res, resultado.data, resultado.meta);
  } catch (err) {
    next(err);
  }
}

async function retirarPermisoController(req, res, next) {
  try {
    const resultado = await retirarPermisoService(
      parseInt(req.params.id, 10),
      parseInt(req.params.idPermiso, 10),
      req.usuario && req.usuario.id
    );
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  crearRolController,
  editarRolController,
  listarRolesController,
  obtenerRolController,
  cambiarEstadoRolController,
  eliminarRolController,
  asignarPermisosController,
  listarPermisosDeRolController,
  retirarPermisoController,
};
