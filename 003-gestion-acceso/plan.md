# Plan — Spec 003 Gestión de acceso

## Alcance implementable con el esquema actual

- Autenticar cuentas activas consultando `Usuario` y `ROL`.
- Verificar hashes bcrypt y migrar a bcrypt, al iniciar sesión correctamente, los hashes SHA2 presentes en `seed.sql`.
- Emitir JWT HS256 con `sub`, `jti` y expiración de ocho horas.
- Bloquear correo/usuario después de cinco intentos fallidos dentro de quince minutos.
- Invalidar el `jti` en el servidor al cerrar sesión y tratar como idempotente el cierre con un JWT firmado ya vencido.

## Límites que no se resuelven sin aprobación

- El bloqueo de intentos y la revocación son locales al proceso Node.js. El esquema no ofrece almacenamiento para intentos ni sesiones; reiniciar el proceso o ejecutar varias instancias no conserva/coordina esos estados.
- Recuperación y restablecimiento requieren `TokenRecuperacion` y un servicio
  de correo. La migración propuesta
  `backend/database/migraciones/002_token_recuperacion.sql` no está aplicada.
  El envío está sujeto a TBD-02; los endpoints informan
  `501 ESQUEMA_ACCESO_PENDIENTE` mientras falten.
- El registro requiere un rol Cliente, una relación entre `Usuario` y `Clientes`, la ciudad solicitada y una decisión para la activación/aprobación. El esquema/seed vigentes no proveen esos elementos, por lo que el endpoint no crea registros parciales.

No se modifica el esquema vigente ni se considera aprobada o aplicada ninguna
migración de `CAMBIOS.md`.
