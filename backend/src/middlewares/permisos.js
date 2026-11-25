/**
 * Middleware de autorización por permisos.
 * Contrato de integración con Spec 003.
 * Verifica que el usuario autenticado tenga el permiso requerido.
 */

function requirePermission(permiso) {
  return (req, res, next) => {
    if (!req.usuario) {
      return res.status(401).json({
        ok: false,
        data: null,
        meta: null,
        error: {
          code: 'AUTH_REQUIRED',
          message: 'Autenticación requerida',
          details: null,
        },
      });
    }

    const tienePermiso = req.usuario.permisos &&
      req.usuario.permisos.includes(permiso);

    if (!tienePermiso) {
      return res.status(403).json({
        ok: false,
        data: null,
        meta: null,
        error: {
          code: 'ACCESS_DENIED',
          message: 'Acceso denegado: permiso insuficiente',
          details: `Se requiere el permiso: ${permiso}`,
        },
      });
    }

    next();
  };
}

module.exports = { requirePermission };
