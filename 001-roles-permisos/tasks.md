# Tareas — Spec 001 Roles y permisos

- [x] Conservar y ampliar modelos de rol y permiso con los atributos de dominio.
- [x] Buscar roles por nombre y descripción, con paginación.
- [x] Implementar crear, editar, cambiar estado y eliminar roles.
- [x] Implementar asociación y retiro transaccional de permisos.
- [x] Registrar las escrituras de roles/permisos en la bitácora.
- [x] Filtrar autorización por estado activo de rol y permiso.
- [x] Agregar pruebas unitarias de reglas, auditoría y transacciones.
- [ ] Aprobar la propuesta de migración y la estructura de `HistorialCambios`.
- [ ] Aplicar migración en una base de pruebas y ejecutar integración real.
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
- [X] Capturas de los casos de éxito con MySQL y datos reales (`FRONTEND/docs/pruebas-ui.md`, verificado el 2026-12-10).
