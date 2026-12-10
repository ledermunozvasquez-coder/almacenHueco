# Tareas — Spec 006 Proveedores

- [x] Revisar Spec 006, SRS v1.0, esquema vigente, seed y CAMBIOS.md.
- [x] Reemplazar consultas incompatibles con la arquitectura y configuración actuales.
- [x] Añadir modelo físico explícito sin reinterpretar columnas de nombre.
- [x] Implementar listado/búsqueda/detalle y últimas compras mediante SQL parametrizado.
- [x] Implementar eliminación segura si no hay compras y convertir restricciones FK a 409.
- [x] Conectar validaciones, roles, permisos, controlador y rutas al router principal.
- [x] Bloquear con errores explícitos alta, edición, estado y filtros de estado dependientes de columnas ausentes.
- [x] Añadir pruebas unitarias, rutas e integración condicional.
- [x] Documentar cambios SQL propuestos sin modificar schema.sql, seed.sql ni CAMBIOS.md.
- [x] Ejecutar pruebas dirigidas y suite completa: 95 aprobadas, 0 fallidas, 6 integraciones omitidas; comprobar sintaxis, carga de rutas y diff.
- [x] Ejecutar integración MySQL cuando exista una base de pruebas accesible. (verificado 2026-12-10 en base de pruebas; ver `backend/docs/evidencias/`)
- [X] Habilitar crear, editar y cambiar estado con los atributos y el backfill de la migración 012.

## Frontend (UI)

- [X] Vista `FRONTEND/src/pages/proveedores/proveedores.html` con HTML fijo, estilos propios y lógica en módulo ES.
- [X] Servicio en `FRONTEND/src/services/` (único punto de `fetch`) para los endpoints de la spec.
- [X] Estados cargando / vacío / error / datos y paginación.
- [X] Errores 401/403/422/409 mostrados al usuario; 422 asociado a cada campo.
- [X] Restricción por rol en la ruta y en los botones (`data-roles`).
- [X] Prueba de humo en Chrome headless sin errores de JavaScript (`FRONTEND/docs/herramientas/prueba-humo-ui.js`), en escritorio y móvil.

## Fuera del alcance de v1

No son tareas de esta entrega de backend: dependen del frontend, de un servicio de correo o de una aprobación externa.

- Capturas de los casos de éxito con MySQL y datos reales (`FRONTEND/docs/pruebas-ui.md`, filas «pendiente BD»).
