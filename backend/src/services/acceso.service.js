const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const entorno = require('../config/entorno');
const ErrorAplicacion = require('../utils/error-aplicacion');
const sesiones = require('../utils/sesiones');
const { crearUsuario } = require('../models/usuario.model');

const COSTO_BCRYPT = 10;

function esHashBcrypt(hash) {
  return typeof hash === 'string' && /^\$2[aby]\$\d{2}\$/.test(hash);
}

function esHashSha256(hash) {
  return typeof hash === 'string' && /^[a-f\d]{64}$/i.test(hash);
}

function hashBcryptNecesitaActualizacion(hash) {
  const coincidencia = hash.match(/^\$2[aby]\$(\d{2})\$/);
  return coincidencia !== null && Number(coincidencia[1]) < COSTO_BCRYPT;
}

function compararSha256(texto, hash) {
  const recibido = Buffer.from(
    crypto.createHash('sha256').update(texto, 'utf8').digest('hex'),
    'hex'
  );
  const almacenado = Buffer.from(hash, 'hex');
  return recibido.length === almacenado.length
    && crypto.timingSafeEqual(recibido, almacenado);
}

function errorCredenciales() {
  return new ErrorAplicacion('El usuario o la contraseña son incorrectos', {
    statusCode: 401,
    code: 'CREDENCIALES_INVALIDAS',
  });
}

const MINUTOS_TOKEN_RECUPERACION = 30;

function hashToken(token) {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
}

async function verificarContrasena(contrasena, hash, passwordHasher) {
  if (esHashBcrypt(hash)) {
    return {
      valida: await passwordHasher.compare(contrasena, hash),
      requiereRehash: hashBcryptNecesitaActualizacion(hash),
    };
  }
  if (esHashSha256(hash)) {
    return { valida: compararSha256(contrasena, hash), requiereRehash: true };
  }
  return { valida: false, requiereRehash: false };
}

function crearServicioAcceso(repository, opciones = {}) {
  const passwordHasher = opciones.passwordHasher || bcrypt;
  const almacen = opciones.sesiones || sesiones;
  const secreto = opciones.jwtSecret || entorno.jwtSecret;
  const crearId = opciones.crearId || (() => crypto.randomUUID());
  const entornoActual = opciones.nodeEnv || entorno.nodeEnv;

  return {
    async iniciarSesion({ correo, contrasena }) {
      const correoNormalizado = correo.trim().toLowerCase();
      if (almacen.estaBloqueado(correoNormalizado)) {
        throw new ErrorAplicacion('Demasiados intentos fallidos. Intente nuevamente en 15 minutos', {
          statusCode: 429,
          code: 'CUENTA_BLOQUEADA',
        });
      }

      const fila = await repository.obtenerUsuarioPorCorreo(correoNormalizado);
      if (!fila || Number(fila.estado) !== 1) {
        almacen.registrarFallo(correoNormalizado);
        throw errorCredenciales();
      }

      const resultado = await verificarContrasena(
        contrasena,
        fila.hash_contrasena,
        passwordHasher
      );
      if (!resultado.valida) {
        almacen.registrarFallo(correoNormalizado);
        throw errorCredenciales();
      }

      almacen.limpiarIntentos(correoNormalizado);
      if (resultado.requiereRehash) {
        const hashBcrypt = await passwordHasher.hash(contrasena, COSTO_BCRYPT);
        await repository.actualizarHashContrasena(fila.id_usuario, hashBcrypt);
      }

      const jti = crearId();
      const token = jwt.sign(
        { sub: String(fila.id_usuario), jti },
        secreto,
        { algorithm: 'HS256', expiresIn: entorno.jwtExpiresIn || '8h' }
      );
      return {
        mensaje: 'Sesión iniciada',
        token,
        usuario: crearUsuario(fila),
      };
    },

    cerrarSesion({ jti, exp }) {
      if (jti && Number.isFinite(Number(exp))) {
        almacen.revocarToken(jti, exp);
      }
      return { mensaje: 'Se ha cerrado la sesión correctamente' };
    },

    async recuperarContrasena({ correo }) {
      const respuesta = {
        mensaje: 'Si el correo está registrado, recibirá un enlace para restablecer la contraseña',
      };
      const fila = await repository.obtenerUsuarioPorCorreo(correo.trim().toLowerCase());
      if (!fila || Number(fila.estado) !== 1) {
        return respuesta;
      }
      const token = crypto.randomBytes(32).toString('hex');
      await repository.guardarTokenRecuperacion({
        idUsuario: fila.id_usuario,
        tokenHash: hashToken(token),
        minutos: MINUTOS_TOKEN_RECUPERACION,
      });
      // TBD-02 (correo) resuelto en /speckit.clarify: mientras no exista servicio SMTP,
      // fuera de producción el token se devuelve para poder completar el flujo.
      if (entornoActual !== 'production') {
        respuesta.token_desarrollo = token;
        respuesta.expira_en_minutos = MINUTOS_TOKEN_RECUPERACION;
      }
      return respuesta;
    },

    async restablecerContrasena({ token, contrasena }) {
      const hash = await passwordHasher.hash(contrasena, COSTO_BCRYPT);
      await repository.ejecutarTransaccion(async (conexion) => {
        const registro = await repository.obtenerTokenVigente(hashToken(token.trim()), conexion);
        if (!registro) {
          throw new ErrorAplicacion('El enlace de recuperación no es válido o ya expiró', {
            statusCode: 400,
            code: 'TOKEN_RECUPERACION_INVALIDO',
          });
        }
        await repository.actualizarHashContrasena(registro.id_usuario, hash, conexion);
        await repository.marcarTokenUsado(registro.id, conexion);
      });
      return { mensaje: 'La contraseña se restableció correctamente' };
    },

    async registrarCliente(datos) {
      const correo = datos.correo.trim().toLowerCase();
      if (await repository.obtenerUsuarioPorCorreo(correo)) {
        throw new ErrorAplicacion('Ya existe una cuenta con ese correo', {
          statusCode: 409,
          code: 'CORREO_DUPLICADO',
        });
      }
      if (await repository.existeDocumento(datos.documento.trim())) {
        throw new ErrorAplicacion('Ya existe un registro con ese documento', {
          statusCode: 409,
          code: 'DOCUMENTO_DUPLICADO',
        });
      }
      const idRol = await repository.obtenerIdRol('Cliente');
      const idTipo = await repository.obtenerIdTipoClienteDetal();
      if (!idRol || !idTipo) {
        throw new ErrorAplicacion('El rol Cliente o el tipo Al Detal no están configurados', {
          statusCode: 503,
          code: 'CONFIGURACION_REGISTRO_INCOMPLETA',
        });
      }
      const hash = await passwordHasher.hash(datos.contrasena, COSTO_BCRYPT);
      const base = {
        tipo_documento: datos.tipo_documento,
        documento: datos.documento.trim(),
        nombre: datos.nombre.trim(),
        apellido: datos.apellido.trim(),
        direccion: datos.direccion.trim(),
        ciudad: datos.ciudad.trim(),
        celular: datos.celular,
        correo,
      };
      try {
        const ids = await repository.ejecutarTransaccion(async (conexion) => {
          const idUsuario = await repository.crearUsuarioCliente({ ...base, hash, id_rol: idRol }, conexion);
          const idCliente = await repository.crearClientePortal({
            ...base,
            id_tipo_cliente: idTipo,
            id_usuario: idUsuario,
          }, conexion);
          return { idUsuario, idCliente };
        });
        // Clarify FR-008: la cuenta queda activa de inmediato (sin aprobación de bodega).
        return {
          mensaje: 'Cuenta creada. Ya puede iniciar sesión',
          id_usuario: ids.idUsuario,
          id_cliente: ids.idCliente,
          estado: 'activo',
        };
      } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
          throw new ErrorAplicacion('El correo o el documento ya están registrados', {
            statusCode: 409,
            code: 'REGISTRO_DUPLICADO',
            cause: error,
          });
        }
        throw error;
      }
    },
  };
}

module.exports = {
  crearServicioAcceso,
  verificarContrasena,
  esHashBcrypt,
  esHashSha256,
  hashBcryptNecesitaActualizacion,
  COSTO_BCRYPT,
};
