/**
 * Controlador de Acceso — Spec 003
 * Endpoints públicos: login, logout, recuperar, restablecer, registro.
 * Formato {ok, data, meta, error}.
 */

const {
  loginService,
  logoutService,
  recuperarService,
  restablecerService,
  registroService,
  obtenerEstadoIntentos,
} = require('./auth.service');

const { success, created, error } = require('../../utils/response');

async function loginController(req, res, next) {
  try {
    const resultado = await loginService({
      correo: req.body.correo,
      password: req.body.password,
    });
    return success(res, {
      usuario: resultado.usuario,
      token: resultado.token,
      expira_en: resultado.expira_en,
      permisos: resultado.permisos,
    }, null, 200);
  } catch (err) {
    next(err);
  }
}

async function logoutController(req, res, next) {
  try {
    const token = req.headers.authorization
      ? req.headers.authorization.replace(/^Bearer\s+/i, '').trim()
      : null;
    const resultado = await logoutService(token);
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

async function recuperarController(req, res, next) {
  try {
    await recuperarService(req.body.correo);
    return success(res, { mensaje: 'Se ha enviado el procedimiento para restablecer la contraseña' });
  } catch (err) {
    next(err);
  }
}

async function restablecerController(req, res, next) {
  try {
    const resultado = await restablecerService({
      token: req.body.token,
      password: req.body.password,
      confirmacion: req.body.confirmacion,
    });
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

async function registroController(req, res, next) {
  try {
    const resultado = await registroService(req.body);
    return created(res, {
      id: resultado.id,
      correo: resultado.correo,
      rol: resultado.rol,
      tipo_cliente: resultado.tipo_cliente,
    }, null, 201);
  } catch (err) {
    next(err);
  }
}

async function intentosController(req, res, next) {
  try {
    const { correo } = req.query;
    const estado = obtenerEstadoIntentos(correo);
    return success(res, estado);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  loginController,
  logoutController,
  recuperarController,
  restablecerController,
  registroController,
  intentosController,
};
