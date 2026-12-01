/**
 * Servicio de Acceso — Spec 003 (Gestión de acceso)
 * Reglas de negocio RN-04.
 * Endpoints públicos: login, logout, recuperar, restablecer, registro.
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const {
  obtenerUsuarioPorCorreo,
} = require('../usuarios/usuarios.repository');
const {
  crearTokenRecuperacion,
  obtenerTokenRecuperacion,
  marcarTokenRecuperacionUsado,
  actualizarContrasenaUsuario,
} = require('./auth.repository');
const { pool } = require('../../config/db');
const { revocarToken } = require('../../middlewares/auth');

const {
  PERMISOS_SISTEMA,
  normalizarClavePermiso,
} = require('../roles-permisos/roles.service');

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '8h';

const MENSAJES = {
  LOGIN_OK: 'Sesión iniciada',
  LOGOUT_OK: 'Se ha cerrado la sesión correctamente',
  CREDENCIALES_INVALIDAS: 'El usuario o la contraseña son incorrectos',
  CUENTA_INACTIVA: 'La cuenta está inactiva',
  CONFIG_ERROR: 'Configuración inválida: JWT_SECRET no está configurado',
  RECUPERAR_OK: 'Se ha enviado el procedimiento para restablecer la contraseña',
  RESTABLECER_OK: 'Se ha restablecido correctamente la contraseña',
  RESTABLECER_ERROR: 'No se ha podido restablecer la contraseña',
  TOKEN_INVALIDO: 'Enlace de restablecimiento inválido o expirado',
  REGISTRO_OK: 'Cuenta de cliente creada correctamente',
  REGISTRO_DUPLICADO: 'El correo o el documento ya están registrados',
  ROLE_CLIENTE_FALTA: 'El rol Cliente no está configurado en la base de datos',
  TIPO_CLIENTE_FALTA: 'El tipo de cliente Detal no está configurado',
};

/**
 * Límite de intentos fallidos de inicio de sesión (RF-ACC-02, RNF-SEG-05).
 * Máximo 5 intentos en 15 minutos; bloqueo de 15 minutos.
 * Implementación en memoria (monolito de un solo servidor).
 */
const intentosFallidos = new Map();

const MAX_INTENTOS = 5;
const VENTANA_MINUTOS = 15;
const BLOQUEO_MINUTOS = 15;

function claveIntentos(identificador) {
  return String(identificador).toLowerCase();
}

function registrarIntentoFallido(correo) {
  const clave = claveIntentos(correo);
  const ahora = Date.now();
  let registro = intentosFallidos.get(clave);
  if (!registro || (registro.bloqueadoHasta && ahora > registro.bloqueadoHasta)) {
    registro = { count: 0, inicioVentana: ahora, bloqueadoHasta: 0 };
    intentosFallidos.set(clave, registro);
  }
  if (ahora - registro.inicioVentana > VENTANA_MINUTOS * 60 * 1000) {
    registro = { count: 0, inicioVentana: ahora, bloqueadoHasta: 0 };
    intentosFallidos.set(clave, registro);
  }
  registro.count += 1;
  if (registro.count >= MAX_INTENTOS) {
    registro.bloqueadoHasta = ahora + BLOQUEO_MINUTOS * 60 * 1000;
  }
  intentosFallidos.set(clave, registro);
  return registro;
}

function obtenerEstadoIntentos(correo) {
  const registro = intentosFallidos.get(claveIntentos(correo)) || {};
  const ahora = Date.now();
  const bloqueado = registro.bloqueadoHasta && ahora < registro.bloqueadoHasta;
  return {
    bloqueado,
    intentos: registro.count || 0,
    bloqueadoHasta: registro.bloqueadoHasta || 0,
  };
}

function resetearIntentos(correo) {
  intentosFallidos.delete(claveIntentos(correo));
}

/**
 * Obtener los permisos efectivos de un usuario según su rol.
 * Administrador tiene acceso total (todos los permisos del catálogo).
 * Los demás roles heredan los permisos asociados en ROLES_has_Permisos.
 */
async function obtenerPermisosUsuario(idUsuario, nombreRol, connection) {
  if (nombreRol === 'Administrador') {
    return PERMISOS_SISTEMA;
  }
  const [rows] = await connOrQuery(connection).query(
    `SELECT p.nombre AS permiso
     FROM Permisos p
     JOIN ROLES_has_Permisos rp ON rp.Permisos_id = p.id
     JOIN Usuario u ON u.ROL_id = rp.ROL_id
     WHERE u.id = ?`,
    [idUsuario]
  );
  return rows
    .map((r) => normalizarClavePermiso(r.permiso))
    .filter((p) => p);
}

function connOrQuery(connection) {
  return connection || pool;
}

function esPasswordValida(password) {
  if (typeof password !== 'string' || password.length < 8) return false;
  return /[A-Z]/.test(password)
    && /[a-z]/.test(password)
    && /[!@#$%^&*(),.?":{}|<>]/.test(password);
}

/**
 * Iniciar sesión (HU-22).
 * RF-ACC-01: correo y contraseña obligatorios, cuenta activa.
 * RF-ACC-02: bloqueo tras 5 intentos fallidos en 15 minutos.
 */
async function loginService({ correo, password }) {
  if (!JWT_SECRET) {
    const err = new Error(MENSAJES.CONFIG_ERROR);
    err.statusCode = 500;
    err.errorCode = 'JWT_CONFIG_ERROR';
    throw err;
  }
  if (!correo || !password) {
    const err = new Error(MENSAJES.CREDENCIALES_INVALIDAS);
    err.statusCode = 401;
    err.errorCode = 'CREDENCIALES_INVALIDAS';
    throw err;
  }

  const estado = obtenerEstadoIntentos(correo);
  if (estado.bloqueado) {
    const err = new Error('Demasiados intentos fallidos. Intente nuevamente en 15 minutos');
    err.statusCode = 423;
    err.errorCode = 'CUENTA_BLOQUEADA';
    throw err;
  }

  const usuario = await obtenerUsuarioPorCorreo(correo);
  const passwordValida = usuario && await bcrypt.compare(password, usuario.contrasena_hash);

  if (!usuario || !passwordValida) {
    registrarIntentoFallido(correo);
    const err = new Error(MENSAJES.CREDENCIALES_INVALIDAS);
    err.statusCode = 401;
    err.errorCode = 'CREDENCIALES_INVALIDAS';
    throw err;
  }

  if (usuario.estado !== 1) {
    registrarIntentoFallido(correo);
    const err = new Error(MENSAJES.CUENTA_INACTIVA);
    err.statusCode = 401;
    err.errorCode = 'CUENTA_INACTIVA';
    throw err;
  }

  resetearIntentos(correo);

  const permisos = await obtenerPermisosUsuario(usuario.id_usuario, usuario.rol);
  const jti = crypto.randomBytes(16).toString('hex');
  const expiraEnSegundos = jwtExpirySeconds(JWT_EXPIRES_IN);
  const token = jwt.sign(
    {
      id: usuario.id_usuario,
      correo: usuario.correo,
      rol: usuario.rol,
      permisos,
      jti,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  return {
    usuario: {
      id: usuario.id_usuario,
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      correo: usuario.correo,
      rol: usuario.rol,
    },
    token,
    expira_en: new Date(Date.now() + expiraEnSegundos * 1000).toISOString(),
    permisos,
    mensaje: MENSAJES.LOGIN_OK,
  };
}

function jwtExpirySeconds(expiresIn) {
  const match = String(expiresIn).match(/^(\d+)([hms])$/);
  if (!match) return 8 * 3600;
  const valor = parseInt(match[1], 10);
  const unidad = match[2];
  if (unidad === 'h') return valor * 3600;
  if (unidad === 'm') return valor * 60;
  return valor;
}

/**
 * Cerrar sesión (HU-23).
 * RF-ACC-03: invalidar el token en el servidor.
 */
async function logoutService(token) {
  revocarToken(token);
  return { mensaje: MENSAJES.LOGOUT_OK };
}

/**
 * Solicitar restablecimiento de contraseña (HU-24).
 * RF-ACC-04: mismo mensaje exista o no el correo; enlace de un solo uso, 30 min.
 * Tabla TokenRecuperacion y envío de correo pendientes (TBD-02).
 */
async function recuperarService(correo) {
  if (!correo || !String(correo).includes('@')) {
    const err = new Error('Correo inválido');
    err.statusCode = 422;
    err.errorCode = 'CORREO_INVALIDO';
    throw err;
  }

  const err = new Error(
    'La recuperación requiere la tabla TokenRecuperacion y un canal SMTP configurado; no se creó ni expuso ningún token'
  );
  err.statusCode = 501;
  err.errorCode = 'RECUPERACION_PENDIENTE_CONFIGURACION';
  throw err;
}

/**
 * Restablecer contraseña (HU-25).
 * RF-ACC-05: enlace vigente, coincidencia y política de complejidad.
 */
async function restablecerService({ token, password, confirmacion }) {
  if (!token || !password || !confirmacion) {
    const err = new Error('Token, contraseña y confirmación son obligatorios');
    err.statusCode = 422;
    err.errorCode = 'CAMPOS_OBLIGATORIOS';
    throw err;
  }
  if (password !== confirmacion) {
    const err = new Error('La contraseña y su confirmación no coinciden');
    err.statusCode = 422;
    err.errorCode = 'CONTRASENAS_NO_COINCIDEN';
    throw err;
  }
  if (!esPasswordValida(password)) {
    const err = new Error('La contraseña debe tener mínimo 8 caracteres, una mayúscula, una minúscula y un signo de puntuación');
    err.statusCode = 422;
    err.errorCode = 'CONTRASENA_POLICIA';
    throw err;
  }

  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  let registro;
  try {
    registro = await obtenerTokenRecuperacion(tokenHash);
  } catch (error) {
    if (error.code === 'ER_NO_SUCH_TABLE') {
      const err = new Error('El restablecimiento requiere la tabla TokenRecuperacion, pendiente de migración');
      err.statusCode = 501;
      err.errorCode = 'RECUPERACION_PENDIENTE_MIGRACION';
      throw err;
    }
    throw error;
  }
  if (!registro) {
    const err = new Error(MENSAJES.TOKEN_INVALIDO);
    err.statusCode = 401;
    err.errorCode = 'TOKEN_RECUPERACION_INVALIDO';
    throw err;
  }
  if (registro.usado === 1) {
    const err = new Error('El enlace de restablecimiento ya fue utilizado');
    err.statusCode = 401;
    err.errorCode = 'TOKEN_YA_USADO';
    throw err;
  }
  if (new Date(registro.expira_en) < new Date()) {
    const err = new Error(MENSAJES.TOKEN_INVALIDO);
    err.statusCode = 401;
    err.errorCode = 'TOKEN_EXPIRADO';
    throw err;
  }

  const contrasenaHash = await bcrypt.hash(password, 10);

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await actualizarContrasenaUsuario(registro.id_usuario, contrasenaHash, connection);
    await marcarTokenRecuperacionUsado(registro.id_token, connection);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  return { mensaje: MENSAJES.RESTABLECER_OK };
}

/**
 * Registrarse como cliente (HU-26).
 * RF-ACC-06, RF-ACC-07: crea usuario Cliente y ficha de cliente al detal.
 * Vinculación a ficha existente (documento sin usuario) pendiente de decisión 003/008.
 */
async function registroService(datos) {
  const {
    tipo_documento, numero_documento, nombre, apellido, correo, contrasena,
    acepta_tratamiento_datos,
  } = datos;

  if (!tipo_documento || !numero_documento || !nombre || !apellido || !correo || !contrasena) {
    const err = new Error('Todos los campos obligatorios deben diligenciarse');
    err.statusCode = 422;
    err.errorCode = 'CAMPOS_OBLIGATORIOS';
    throw err;
  }
  if (!esPasswordValida(contrasena)) {
    const err = new Error('La contraseña debe tener mínimo 8 caracteres, una mayúscula, una minúscula y un signo de puntuación');
    err.statusCode = 422;
    err.errorCode = 'CONTRASENA_POLICIA';
    throw err;
  }
  if (!acepta_tratamiento_datos) {
    const err = new Error('Debe autorizar el tratamiento de datos personales (Ley 1581 de 2012)');
    err.statusCode = 422;
    err.errorCode = 'AUTORIZACION_DATOS_REQUERIDA';
    throw err;
  }

  const err = new Error(
    'El registro requiere la relación persistente Usuario–Cliente y la decisión pendiente sobre activación de cuentas nuevas'
  );
  err.statusCode = 501;
  err.errorCode = 'REGISTRO_CLIENTE_PENDIENTE_CONTRATO';
  throw err;
}

module.exports = {
  loginService,
  logoutService,
  recuperarService,
  restablecerService,
  registroService,
  obtenerEstadoIntentos,
  MENSAJES,
};
