# Tareas — Spec 001 Roles y permisos

- [x] Conservar y ampliar modelos de rol y permiso con los atributos de dominio.
- [x] Buscar roles por nombre y descripción, con paginación.
- [x] Implementar crear, editar y eliminar roles.
- [x] Implementar cambio de estado de rol (HU-06) con la migración 014. (verificado 2026-12-10 en base de pruebas)
- [x] Implementar asociación y retiro transaccional de permisos.
- [x] Registrar las escrituras de roles/permisos en la bitácora.
- [x] Filtrar autorización por estado activo de rol y permiso. (verificado 2026-12-10 en base de pruebas)
- [x] Agregar pruebas unitarias de reglas, auditoría y transacciones.
- [x] Aplicar migración en una base de pruebas y ejecutar integración real. (verificado 2026-12-10 en base de pruebas; ver `backend/docs/evidencias/`)
- [X] Definir administración del catálogo de permisos: fuera de v1, se siembra por migración (ver Clarifications).
  como endpoint; la Spec actual no define su contrato HTTP.

## Frontend (UI)

- [X] Vista `FRONTEND/src/pages/roles/roles.html` con HTML fijo, estilos propios y lógica en módulo ES.
- [X] Servicio en `FRONTEND/src/services/` (único punto de `fetch`) para los endpoints de la spec.
- [X] Estados cargando / vacío / error / datos y paginación.
- [X] Errores 401/403/422/409 mostrados al usuario; 422 asociado a cada campo.
- [X] Restricción por rol en la ruta y en los botones (`data-roles`).
- [X] Diálogo de permisos con alta y retiro diferencial.
- [X] Prueba de humo en Chrome headless sin errores de JavaScript (`FRONTEND/docs/herramientas/prueba-humo-ui.js`), en escritorio y móvil.

## Fuera del alcance de v1

No son tareas de esta entrega de backend: dependen del frontend, de un servicio de correo o de una aprobación externa.

- Aprobar la propuesta de migración y la estructura de `HistorialCambios`.
- Capturas de los casos de éxito con MySQL y datos reales (`FRONTEND/docs/pruebas-ui.md`, filas «pendiente BD»).
