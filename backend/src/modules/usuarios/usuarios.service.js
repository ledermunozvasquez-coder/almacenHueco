/**
 * Servicio de Usuarios — Spec 002 (Gestión de usuarios)
 * Reglas de negocio RN-03.
 * Contraseñas con bcrypt (costo ≥ 10, RNF-SEG-02).
 */

const bcrypt = require('bcryptjs');
const {
  listarUsuarios,
  obtenerUsuarioPorId,
  obtenerUsuarioPorCorreo,
  existeUsuarioConCorreo,
  existeUsuarioConDocumento,
  existeRol,
  contarDependenciasUsuario,
  crearUsuario,
  editarUsuario,
  cambiarEstadoUsuario,
  eliminarUsuario,
  contarAdministradoresActivos,
} = require('./usuarios.repository');
const { pool } = require('../../config/db');
const { registrarHistorial } = require('../../utils/historial');

const BCRYPT_COST = 10;

const MENSAJES = {
  CREADO: 'Usuario creado correctamente',
  EDITADO: 'Usuario modificado correctamente',
  ESTADO: 'Estado del usuario actualizado correctamente',
  ELIMINADO: 'Usuario eliminado correctamente',
  CORREO_DUPLICADO: 'Ya existe un usuario con ese correo',
  DOCUMENTO_DUPLICADO: 'Ya existe un usuario con ese documento',
  NO_ENCONTRADO: 'Usuario no encontrado',
  UNICO_ADMIN: 'No se puede eliminar el único Administrador del sistema',
  TIENE_DEPENDENCIAS: 'No se puede eliminar el usuario: tiene registros asociados',
  NO_ROL: 'El rol indicado no existe',
};

function esPasswordValida(password) {
  if (typeof password !== 'string' || password.length < 8) return false;
  const tieneMayuscula = /[A-Z]/.test(password);
  const tieneMinuscula = /[a-z]/.test(password);
  const tienePuntuacion = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  return tieneMayuscula && tieneMinuscula && tienePuntuacion;
}

async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_COST);
}

/**
 * Crear un usuario (HU-12).
 * RF-USR-01, RF-USR-02: nombre, apellido, documento, correo único, rol y contraseña obligatorios.
 */
async function crearUsuarioService(datos, id_usuario_creador) {
  const {
    nombre, apellido, tipo_documento, documento, ubicacion, correo, celular,
    direccion, id_rol, contrasena, estado = 1,
  } = datos;

  if (!nombre || !apellido || !tipo_documento || !documento || !correo || !id_rol || !contrasena) {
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

  const correoExiste = await existeUsuarioConCorreo(correo);
  if (correoExiste) {
    const err = new Error(MENSAJES.CORREO_DUPLICADO);
    err.statusCode = 409;
    err.errorCode = 'CORREO_DUPLICADO';
    throw err;
  }
  const documentoExiste = await existeUsuarioConDocumento(documento);
  if (documentoExiste) {
    const err = new Error(MENSAJES.DOCUMENTO_DUPLICADO);
    err.statusCode = 409;
    err.errorCode = 'DOCUMENTO_DUPLICADO';
    throw err;
  }
  const rolExiste = await existeRol(id_rol);
  if (!rolExiste) {
    const err = new Error(MENSAJES.NO_ROL);
    err.statusCode = 400;
    err.errorCode = 'ROL_INEXISTENTE';
    throw err;
  }

  const contrasena_hash = await hashPassword(contrasena);

  const idUsuario = await crearUsuario({
    nombre, apellido, tipo_documento, documento, ubicacion, correo,
    celular, direccion, id_rol, contrasena_hash, estado,
  });

  if (id_usuario_creador) {
    await registrarHistorial(
      pool,
      {
        tabla: 'Usuario',
        id_registro: idUsuario,
        accion: 'CREAR_USUARIO',
        valores_nuevo: JSON.stringify({
          nombre, apellido, documento, correo, id_rol, estado,
        }),
        id_usuario: id_usuario_creador,
      }
    );
  }

  return { id: idUsuario, correo, mensaje: MENSAJES.CREADO };
}

/**
 * Listar usuarios (HU-13, HU-14).
 */
async function listarUsuariosService({ page, limit, rol, estado, q }) {
  return listarUsuarios({ page, limit, rol, estado, q });
}

/**
 * Detalle de un usuario sin contraseña (HU-15, HU-19).
 */
async function obtenerUsuarioService(idUsuario) {
  const usuario = await obtenerUsuarioPorId(idUsuario);
  if (!usuario) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'USUARIO_NO_ENCONTRADO';
    throw err;
  }
  return usuario;
}

/**
 * Editar un usuario (administrador) (HU-16).
 */
async function editarUsuarioService(idUsuario, datos, id_usuario) {
  const usuario = await obtenerUsuarioPorId(idUsuario);
  if (!usuario) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'USUARIO_NO_ENCONTRADO';
    throw err;
  }

  if (datos.correo && datos.correo !== usuario.correo) {
    const existe = await existeUsuarioConCorreo(datos.correo, idUsuario);
    if (existe) {
      const err = new Error(MENSAJES.CORREO_DUPLICADO);
      err.statusCode = 409;
      err.errorCode = 'CORREO_DUPLICADO';
      throw err;
    }
  }
  if (datos.documento && datos.documento !== usuario.documento) {
    const existe = await existeUsuarioConDocumento(datos.documento, idUsuario);
    if (existe) {
      const err = new Error(MENSAJES.DOCUMENTO_DUPLICADO);
      err.statusCode = 409;
      err.errorCode = 'DOCUMENTO_DUPLICADO';
      throw err;
    }
  }
  if (datos.id_rol && !(await existeRol(datos.id_rol))) {
    const err = new Error(MENSAJES.NO_ROL);
    err.statusCode = 400;
    err.errorCode = 'ROL_INEXISTENTE';
    throw err;
  }

  const datosParaGuardar = { ...datos };
  if (datos.contrasena) {
    datosParaGuardar.contrasena_hash = await hashPassword(datos.contrasena);
    delete datosParaGuardar.contrasena;
  }

  const exito = await editarUsuario(idUsuario, datosParaGuardar);
  if (!exito) {
    const err = new Error('No se pudo modificar el usuario');
    err.statusCode = 500;
    err.errorCode = 'UPDATE_FAILED';
    throw err;
  }

  await registrarHistorial(
    pool,
    {
      tabla: 'Usuario',
      id_registro: idUsuario,
      accion: 'EDITAR_USUARIO',
      valores_nuevo: JSON.stringify(datos),
      id_usuario,
    }
  );

  return { id: idUsuario, mensaje: MENSAJES.EDITADO };
}

/**
 * Editar mi propia información (HU-20).
 * RF-USR-11: nombre, apellido, correo, celular, dirección y contraseña;
 * impide modificar documento, ubicación y rol.
 */
async function editarMiPerfilService(idUsuario, datos) {
  const usuario = await obtenerUsuarioPorId(idUsuario);
  if (!usuario) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'USUARIO_NO_ENCONTRADO';
    throw err;
  }

  const editables = ['nombre', 'apellido', 'correo', 'celular', 'direccion', 'contrasena'];
  const datosParaGuardar = {};
  for (const campo of editables) {
    if (datos[campo] !== undefined) datosParaGuardar[campo] = datos[campo];
  }
  if (Object.keys(datosParaGuardar).length === 0) {
    const err = new Error('No hay campos editables para actualizar');
    err.statusCode = 422;
    err.errorCode = 'SIN_CAMBIOS';
    throw err;
  }

  if (datosParaGuardar.correo && datosParaGuardar.correo !== usuario.correo) {
    const existe = await existeUsuarioConCorreo(datosParaGuardar.correo, idUsuario);
    if (existe) {
      const err = new Error(MENSAJES.CORREO_DUPLICADO);
      err.statusCode = 409;
      err.errorCode = 'CORREO_DUPLICADO';
      throw err;
    }
  }
  if (datosParaGuardar.contrasena) {
    if (!esPasswordValida(datosParaGuardar.contrasena)) {
      const err = new Error('La contraseña debe tener mínimo 8 caracteres, una mayúscula, una minúscula y un signo de puntuación');
      err.statusCode = 422;
      err.errorCode = 'CONTRASENA_POLICIA';
      throw err;
    }
    datosParaGuardar.contrasena_hash = await hashPassword(datosParaGuardar.contrasena);
    delete datosParaGuardar.contrasena;
  }

  const exito = await editarUsuario(idUsuario, datosParaGuardar);
  if (!exito) {
    const err = new Error('No se pudo modificar el usuario');
    err.statusCode = 500;
    err.errorCode = 'UPDATE_FAILED';
    throw err;
  }

  return { id: idUsuario, mensaje: 'El usuario ha sido modificado correctamente' };
}

/**
 * Cambiar el estado de un usuario (HU-17).
 * Solo Administrador.
 */
async function cambiarEstadoUsuarioService(idUsuario, estado, id_usuario) {
  if (estado !== 1 && estado !== 0 && estado !== '1' && estado !== '0') {
    const err = new Error('Estado inválido');
    err.statusCode = 422;
    err.errorCode = 'ESTADO_INVALIDO';
    throw err;
  }
  const estadoNumerico = parseInt(estado, 10);

  const usuario = await obtenerUsuarioPorId(idUsuario);
  if (!usuario) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'USUARIO_NO_ENCONTRADO';
    throw err;
  }

  const exito = await cambiarEstadoUsuario(idUsuario, estadoNumerico);
  if (!exito) {
    const err = new Error('No se pudo actualizar el estado');
    err.statusCode = 500;
    err.errorCode = 'UPDATE_FAILED';
    throw err;
  }

  await registrarHistorial(
    pool,
    {
      tabla: 'Usuario',
      id_registro: idUsuario,
      accion: `CAMBIO_ESTADO_${estadoNumerico}`,
      valores_nuevo: JSON.stringify({ estado: estadoNumerico }),
      id_usuario,
    }
  );

  return { id: idUsuario, estado: estadoNumerico, mensaje: MENSAJES.ESTADO };
}

/**
 * Eliminar un usuario (HU-18).
 * RF-USR-08, RF-USR-09: sin dependencias y nunca el único Administrador.
 */
async function eliminarUsuarioService(idUsuario, id_usuario) {
  const usuario = await obtenerUsuarioPorId(idUsuario);
  if (!usuario) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'USUARIO_NO_ENCONTRADO';
    throw err;
  }

  const dependencias = await contarDependenciasUsuario(idUsuario);
  if (dependencias.pedidos > 0) {
    const err = new Error(MENSAJES.TIENE_DEPENDENCIAS);
    err.statusCode = 409;
    err.errorCode = 'USUARIO_CON_DEPENDENCIAS';
    throw err;
  }

  const esAdmin = usuario.rol === 'Administrador';
  if (esAdmin) {
    const totalAdmin = await contarAdministradoresActivos();
    if (totalAdmin <= 1) {
      const err = new Error(MENSAJES.UNICO_ADMIN);
      err.statusCode = 409;
      err.errorCode = 'UNICO_ADMINISTRADOR';
      throw err;
    }
  }

  const exito = await eliminarUsuario(idUsuario);
  if (!exito) {
    const err = new Error('No se pudo eliminar el usuario');
    err.statusCode = 500;
    err.errorCode = 'DELETE_FAILED';
    throw err;
  }

  await registrarHistorial(
    pool,
    {
      tabla: 'Usuario',
      id_registro: idUsuario,
      accion: 'ELIMINAR_USUARIO',
      valores_anterior: JSON.stringify({ nombre: usuario.nombre, correo: usuario.correo }),
      id_usuario,
    }
  );

  return { id: idUsuario, mensaje: MENSAJES.ELIMINADO };
}

module.exports = {
  crearUsuarioService,
  listarUsuariosService,
  obtenerUsuarioService,
  editarUsuarioService,
  editarMiPerfilService,
  cambiarEstadoUsuarioService,
  eliminarUsuarioService,
  esPasswordValida,
  MENSAJES,
};
