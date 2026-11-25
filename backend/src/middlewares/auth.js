/**
 * Middleware de autenticación JWT.
 * Este archivo es un contrato de integración con la Spec 003 (Gestión de acceso).
 * Cuando el módulo 003 esté disponible, este middleware debe importar y usar
 * la implementación real de verificación de JWT.
 *
 * Mientras tanto, establece req.usuario con un usuario semilla para pruebas.
 */

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      ok: false,
      data: null,
      meta: null,
      error: {
        code: 'TOKEN_REQUIRED',
        message: 'Se requiere token de autenticación',
        details: null,
      },
    });
  }

  // TODO: Integrar con Spec 003 - verificar JWT real
  // const decoded = jwt.verify(token, process.env.JWT_SECRET);
  // req.usuario = decoded;

  // Usuario semilla para pruebas mientras 003 no esté disponible
  req.usuario = {
    id: 1,
    correo: 'admin@alhueco.local',
    rol: 'Administrador',
    permisos: ['pedidos_crear', 'pedidos_editar_estado', 'pedidos_anular',
      'creditos_crear', 'creditos_anular', 'abonos_registrar',
      'ventas_crear', 'ventas_anular', 'indicadores_ver'],
  };

  next();
}

module.exports = { authenticateToken };
