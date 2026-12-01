/**
 * Servicio de Roles — Spec 001 (Roles y permisos)
 * Reglas de negocio RN-01, RN-02.
 * Orquesta transacciones entre repositorios.
 *
 * PENDIENTES DE MIGRACIÓN (ver backend/database/CAMBIOS.md, sección 001 y
 * PLAN_MIGRACIONES_PROPUESTAS.md):
 *   - Columnas `descripcion`, `estado` e `id_usuario_creador` en tabla ROL (V001_001).
 *   - Tabla HistorialCambios para trazabilidad RNF-SEG-07.
 * Mientras no se apliquen, `descripcion` se valida pero no persiste, y los cambios
 * de estado/eliminación operan sobre el esquema físico actual.
 */

const {
  listarRoles,
  obtenerRolPorId,
  existeRolConNombre,
  contarUsuariosDeRol,
  crearRol,
  editarRol,
  cambiarEstadoRol,
  eliminarRol,
  asociarPermisosARol,
  obtenerIdsPermisosDeRol,
  retirarPermisoDeRol,
  contarPermisosDeRol,
  listarPermisos,
  obtenerPermisoPorId,
  existePermisoConNombre,
  normalizarClavePermiso,
} = require('./roles.repository');

const { pool } = require('../../config/db');
const { registrarHistorial } = require('../../utils/historial');

const MENSAJES = {
  CREADO: 'Rol creado correctamente',
  EDITADO: 'Se ha editado el rol correctamente',
  ELIMINADO: 'Se ha eliminado correctamente el rol',
  DUPLICADO: 'Ya existe un rol con ese nombre',
  NO_ENCONTRADO: 'Rol no encontrado',
  TIENE_USUARIOS: 'No se puede inactivar o eliminar el rol: tiene usuarios asociados',
  ULTIMO_PERMISO: 'No se puede retirar el último permiso del rol',
  ESTADO_NO_PERMITIDO: 'No se puede cambiar el estado de un rol base con usuarios activos',
};

/**
 * Crear un rol con permisos asociados (HU-01).
 * RF-ROL-01, RF-ROL-02: nombre obligatorio y único; permisos obligatorios (≥1);
 * estado activo por defecto.
 */
async function crearRolService({ nombre_rol, descripcion, permisos, id_usuario }) {
  if (!nombre_rol || String(nombre_rol).trim().length < 3) {
    const err = new Error('El nombre del rol es obligatorio (mínimo 3 caracteres)');
    err.statusCode = 422;
    err.errorCode = 'NOMBRE_ROL_INVALIDO';
    throw err;
  }
  if (!descripcion || String(descripcion).trim().length < 5) {
    const err = new Error('La descripción es obligatoria (mínimo 5 caracteres)');
    err.statusCode = 422;
    err.errorCode = 'DESCRIPCION_INVALIDA';
    throw err;
  }
  if (!Array.isArray(permisos) || permisos.length === 0) {
    const err = new Error('Debe asociar al menos un permiso');
    err.statusCode = 422;
    err.errorCode = 'PERMISOS_REQUERIDOS';
    throw err;
  }

  const existe = await existeRolConNombre(String(nombre_rol).trim());
  if (existe) {
    const err = new Error(MENSAJES.DUPLICADO);
    err.statusCode = 409;
    err.errorCode = 'ROL_DUPLICADO';
    throw err;
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const idRol = await crearRol(
      { nombre_rol: String(nombre_rol).trim(), descripcion },
      connection
    );

    const idsValidos = [];
    for (const idPermiso of permisos) {
      const permiso = await obtenerPermisoPorId(idPermiso, connection);
      if (!permiso) {
        const err = new Error(`El permiso ${idPermiso} no existe`);
        err.statusCode = 400;
        err.errorCode = 'PERMISO_INEXISTENTE';
        throw err;
      }
      idsValidos.push(idPermiso);
    }

    await asociarPermisosARol(idRol, idsValidos, connection);

    if (id_usuario) {
      await registrarHistorial(
        connection,
        {
          tabla: 'ROL',
          id_registro: idRol,
          accion: 'CREAR',
          valores_nuevo: JSON.stringify({ nombre_rol, descripcion, permisos: idsValidos }),
          id_usuario,
        }
      );
    }

    await connection.commit();
    return { id: idRol, nombre_rol: String(nombre_rol).trim(), estado: 'activo', mensaje: MENSAJES.CREADO };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Editar nombre y descripción de un rol (HU-02).
 * RF-ROL-04: impedir cambiar nombre si el rol tiene dependencias (usuarios asociados).
 */
async function editarRolService(idRol, { nombre_rol, descripcion, id_usuario }) {
  const rol = await obtenerRolPorId(idRol);
  if (!rol) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'ROL_NO_ENCONTRADO';
    throw err;
  }

  const nombreNuevo = nombre_rol ? String(nombre_rol).trim() : rol.nombre_rol;
  if (nombreNuevo !== rol.nombre_rol) {
    const usuarios = await contarUsuariosDeRol(idRol);
    if (usuarios > 0) {
      const err = new Error('No se puede cambiar el nombre: el rol tiene usuarios asociados');
      err.statusCode = 409;
      err.errorCode = 'ROL_CON_DEPENDENCIAS';
      throw err;
    }
    const duplicado = await existeRolConNombre(nombreNuevo, idRol);
    if (duplicado) {
      const err = new Error(MENSAJES.DUPLICADO);
      err.statusCode = 409;
      err.errorCode = 'ROL_DUPLICADO';
      throw err;
    }
  }

  const valoresAnterior = JSON.stringify({ nombre_rol: rol.nombre_rol, descripcion: rol.descripcion });
  const valoresNuevo = JSON.stringify({ nombre_rol: nombreNuevo, descripcion });

  const exito = await editarRol(idRol, { nombre_rol: nombreNuevo, descripcion });
  if (!exito) {
    const err = new Error('No se pudo actualizar el rol');
    err.statusCode = 500;
    err.errorCode = 'UPDATE_FAILED';
    throw err;
  }

  if (id_usuario) {
    await registrarHistorial(
      pool,
      {
        tabla: 'ROL',
        id_registro: idRol,
        accion: 'EDITAR',
        valores_anterior: valoresAnterior,
        valores_nuevo: valoresNuevo,
        id_usuario,
      }
    );
  }

  return { id: idRol, nombre_rol: nombreNuevo, mensaje: MENSAJES.EDITADO };
}

/**
 * Listar roles (HU-03, HU-04).
 */
async function listarRolesService({ page, limit, q }) {
  return listarRoles({ page, limit, q });
}

/**
 * Ver detalle de un rol con permisos (HU-05).
 */
async function obtenerRolService(idRol) {
  return obtenerRolPorId(idRol);
}

/**
 * Cambiar el estado de un rol (HU-06).
 * RF-ROL-10: impedir inactivar roles con usuarios activos o roles base.
 */
async function cambiarEstadoRolService(idRol, estado, id_usuario) {
  if (!['activo', 'inactivo'].includes(estado)) {
    const err = new Error('Estado inválido: debe ser activo o inactivo');
    err.statusCode = 422;
    err.errorCode = 'ESTADO_INVALIDO';
    throw err;
  }

  const rol = await obtenerRolPorId(idRol);
  if (!rol) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'ROL_NO_ENCONTRADO';
    throw err;
  }

  if (estado === 'inactivo') {
    const usuarios = await contarUsuariosDeRol(idRol);
    if (usuarios > 0) {
      const err = new Error(MENSAJES.TIENE_USUARIOS);
      err.statusCode = 409;
      err.errorCode = 'ROL_CON_USUARIOS_ACTIVOS';
      throw err;
    }
  }

  const exito = await cambiarEstadoRol(idRol, estado);
  if (!exito) {
    const err = new Error('No se pudo cambiar el estado del rol');
    err.statusCode = 500;
    err.errorCode = 'UPDATE_FAILED';
    throw err;
  }

  if (id_usuario) {
    await registrarHistorial(
      pool,
      {
        tabla: 'ROL',
        id_registro: idRol,
        accion: `CAMBIO_ESTADO_${estado.toUpperCase()}`,
        valores_nuevo: JSON.stringify({ estado }),
        id_usuario,
      }
    );
  }

  return { id: idRol, estado, mensaje: 'El estado del rol se actualizó correctamente' };
}

/**
 * Eliminar un rol (HU-07).
 * RF-ROL-11: eliminar roles sin usuarios asociados.
 */
async function eliminarRolService(idRol, id_usuario) {
  const rol = await obtenerRolPorId(idRol);
  if (!rol) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'ROL_NO_ENCONTRADO';
    throw err;
  }

  const usuarios = await contarUsuariosDeRol(idRol);
  if (usuarios > 0) {
    const err = new Error('No se puede eliminar el rol: tiene usuarios asociados');
    err.statusCode = 409;
    err.errorCode = 'ROL_CON_USUARIOS';
    throw err;
  }

  const exito = await eliminarRol(idRol);
  if (!exito) {
    const err = new Error('No se pudo eliminar el rol');
    err.statusCode = 500;
    err.errorCode = 'DELETE_FAILED';
    throw err;
  }

  if (id_usuario) {
    await registrarHistorial(
      pool,
      {
        tabla: 'ROL',
        id_registro: idRol,
        accion: 'ELIMINAR',
        valores_anterior: JSON.stringify({ nombre_rol: rol.nombre_rol }),
        id_usuario,
      }
    );
  }

  return { id: idRol, mensaje: MENSAJES.ELIMINADO };
}

/**
 * Asociar permisos a un rol (HU-08).
 */
async function asignarPermisosService(idRol, idsPermisos, id_usuario) {
  const rol = await obtenerRolPorId(idRol);
  if (!rol) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'ROL_NO_ENCONTRADO';
    throw err;
  }

  if (!Array.isArray(idsPermisos) || idsPermisos.length === 0) {
    const err = new Error('Debe enviar al menos un permiso');
    err.statusCode = 422;
    err.errorCode = 'PERMISOS_REQUERIDOS';
    throw err;
  }

  const idsValidos = [];
  for (const idPermiso of idsPermisos) {
    const permiso = await obtenerPermisoPorId(idPermiso);
    if (!permiso) {
      const err = new Error(`El permiso ${idPermiso} no existe`);
      err.statusCode = 400;
      err.errorCode = 'PERMISO_INEXISTENTE';
      throw err;
    }
    idsValidos.push(idPermiso);
  }

  await asociarPermisosARol(idRol, idsValidos);

  if (id_usuario) {
    await registrarHistorial(
      pool,
      {
        tabla: 'ROLES_has_Permisos',
        id_registro: idRol,
        accion: 'ASIGNAR_PERMISOS',
        valores_nuevo: JSON.stringify({ permisos: idsValidos }),
        id_usuario,
      }
    );
  }

  const actualizado = await obtenerRolPorId(idRol);
  return { id: idRol, permisos: actualizado.permisos, mensaje: 'Permisos asociados correctamente' };
}

/**
 * Listar permisos de un rol (HU-09, HU-10).
 */
async function listarPermisosDeRolService(idRol, { page, limit, q }) {
  const rol = await obtenerRolPorId(idRol);
  if (!rol) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'ROL_NO_ENCONTRADO';
    throw err;
  }

  let permisos = rol.permisos || [];
  if (q) {
    const qLower = String(q).toLowerCase();
    permisos = permisos.filter((p) =>
      (p.nombre || '').toLowerCase().includes(qLower) ||
      String(p.id_permiso || '').includes(qLower)
    );
  }

  const pageNum = parseInt(page, 10) || 1;
  const limitNum = parseInt(limit, 10) || 10;
  const offset = (pageNum - 1) * limitNum;
  const data = permisos.slice(offset, offset + limitNum);

  return {
    data,
    rol: { id: idRol, nombre_rol: rol.nombre_rol },
    meta: { page: pageNum, limit: limitNum, total: permisos.length },
  };
}

/**
 * Retirar un permiso de un rol (HU-11).
 * RF-ROL-17: mantener al menos un permiso.
 */
async function retirarPermisoService(idRol, idPermiso, id_usuario) {
  const rol = await obtenerRolPorId(idRol);
  if (!rol) {
    const err = new Error(MENSAJES.NO_ENCONTRADO);
    err.statusCode = 404;
    err.errorCode = 'ROL_NO_ENCONTRADO';
    throw err;
  }

  const totalPermisos = await contarPermisosDeRol(idRol);
  if (totalPermisos <= 1) {
    const err = new Error(MENSAJES.ULTIMO_PERMISO);
    err.statusCode = 409;
    err.errorCode = 'ULTIMO_PERMISO';
    throw err;
  }

  const tiene = rol.permisos.some((p) => p.id_permiso === idPermiso);
  if (!tiene) {
    const err = new Error('El permiso no está asociado a este rol');
    err.statusCode = 404;
    err.errorCode = 'PERMISO_NO_ASOCIADO';
    throw err;
  }

  const exito = await retirarPermisoDeRol(idRol, idPermiso);
  if (!exito) {
    const err = new Error('No se pudo retirar el permiso');
    err.statusCode = 500;
    err.errorCode = 'DELETE_FAILED';
    throw err;
  }

  if (id_usuario) {
    await registrarHistorial(
      pool,
      {
        tabla: 'ROLES_has_Permisos',
        id_registro: idRol,
        accion: 'RETIRAR_PERMISO',
        valores_nuevo: JSON.stringify({ permiso_retirado: idPermiso }),
        id_usuario,
      }
    );
  }

  return { id: idRol, permiso_retirado: idPermiso, mensaje: 'Permiso retirado correctamente' };
}

/**
 * Catálogo de permisos del sistema (claves usadas por requirePermission).
 * Se usa para otorgar acceso total al Administrador al iniciar sesión.
 */
const PERMISOS_SISTEMA = [
  'roles_crear', 'roles_editar', 'roles_estado', 'roles_eliminar', 'roles_listar', 'roles_ver',
  'permisos_listar', 'permisos_asignar', 'permisos_retirar',
  'usuarios_crear', 'usuarios_editar', 'usuarios_estado', 'usuarios_eliminar', 'usuarios_listar', 'usuarios_ver', 'usuarios_me',
  'categorias_crear', 'categorias_editar', 'categorias_estado', 'categorias_eliminar', 'categorias_listar', 'categorias_ver',
  'productos_crear', 'productos_editar', 'productos_estado', 'productos_eliminar', 'productos_listar', 'productos_ver', 'productos_ajuste', 'productos_ver_costos', 'catalogo_ver',
  'proveedores_crear', 'proveedores_editar', 'proveedores_estado', 'proveedores_eliminar', 'proveedores_listar', 'proveedores_ver',
  'compras_crear', 'compras_anular', 'compras_listar', 'compras_ver',
  'clientes_crear', 'clientes_editar', 'clientes_estado', 'clientes_eliminar', 'clientes_listar', 'clientes_ver',
  'pedidos_crear', 'pedidos_editar_estado', 'pedidos_anular', 'pedidos_listar', 'pedidos_ver', 'pedidos_envio',
  'ventas_crear', 'ventas_anular', 'ventas_listar', 'ventas_ver',
  'creditos_crear', 'creditos_editar_estado', 'creditos_anular', 'creditos_listar', 'creditos_ver',
  'abonos_registrar', 'abonos_verificar', 'abonos_listar',
  'indicadores_ver',
];

module.exports = {
  crearRolService,
  editarRolService,
  listarRolesService,
  obtenerRolService,
  cambiarEstadoRolService,
  eliminarRolService,
  asignarPermisosService,
  listarPermisosDeRolService,
  retirarPermisoService,
  listarPermisos,
  normalizarClavePermiso,
  PERMISOS_SISTEMA,
  MENSAJES,
};
