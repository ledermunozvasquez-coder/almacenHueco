# Tareas — Spec 003 Gestión de acceso

- [x] Implementar lectura de credenciales mediante `mysql2/promise` y parámetros.
- [x] Aceptar bcrypt y migrar hashes SHA2 semilla a bcrypt al autenticar correctamente.
- [x] Emitir JWT con vencimiento de ocho horas y `jti`.
- [x] Implementar bloqueo temporal de cinco intentos y cierre/revocación de sesión.
- [x] Validar las entradas de login, recuperación, restablecimiento y registro.
- [x] Exponer endpoints bloqueados con errores explícitos para dependencias faltantes.
- [x] Preparar migración versionada propuesta para `TokenRecuperacion`, sin aplicarla.
- [x] Agregar pruebas unitarias, middleware y rutas.
- [x] Ejecutar suite completa del estado actual: 168 aprobadas, 0 fallidas, 12 integraciones omitidas.
- [x] Ejecutar integración real cuando MySQL esté disponible. (verificado 2026-12-10 en base de pruebas; ver `backend/docs/evidencias/`)
- [X] Crear `TokenRecuperacion` (migración 012) con token SHA-256, 30 minutos y un solo uso.
- [X] Resolver la aclaración de activación (activo de inmediato) y el flujo de recuperación sin correo (ver Clarifications).

## Frontend (UI)

- [X] Vista `FRONTEND/src/pages/acceso/*.html` con HTML fijo, estilos propios y lógica en módulo ES.
- [X] Servicio en `FRONTEND/src/services/` (único punto de `fetch`) para los endpoints de la spec.
- [X] Estados cargando / vacío / error / datos y paginación.
- [X] Errores 401/403/422/409 mostrados al usuario; 422 asociado a cada campo.
- [X] Restricción por rol en la ruta y en los botones (`data-roles`).
- [X] Login, registro, recuperación y restablecimiento.
- [X] Gestión de sesión en `sessionStorage`, logout con revocación, redirección por 401.
- [X] Prueba de humo en Chrome headless sin errores de JavaScript (`FRONTEND/docs/herramientas/prueba-humo-ui.js`), en escritorio y móvil.

## Fuera del alcance de v1

No son tareas de esta entrega de backend: dependen del frontend, de un servicio de correo o de una aprobación externa.

- Obtener aprobación para almacenamiento persistente de intentos de inicio de sesión.
- Aprobar la regla de eliminación de cuentas y el comportamiento de enlaces previos de la migración 002.
- Configurar el transporte real de correo (TBD-02) en una versión posterior.
- Capturas de los casos de éxito con MySQL y datos reales (`FRONTEND/docs/pruebas-ui.md`, filas «pendiente BD»).
