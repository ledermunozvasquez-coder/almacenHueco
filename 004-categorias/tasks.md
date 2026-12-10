# Tareas — Spec 004 Categorías de productos

- [x] Implementar modelo y consultas parametrizadas para lista, búsqueda, detalle y productos asociados.
- [x] Implementar alta de categorías raíz y mapeo de duplicados.
- [x] Implementar cambio de estado y eliminación protegida por productos asociados.
- [x] Conectar rutas, validaciones, permisos, controladores y servicio.
- [x] Documentar las limitaciones de jerarquía e historial.
- [x] Agregar pruebas de modelo, repositorio, servicio, rutas e integración condicional.
- [x] Ejecutar pruebas dirigidas: 8 aprobadas, 0 fallidas, 1 integración omitida.
- [x] Ejecutar suite completa después de los cambios de categorías: 58 aprobadas, 0 fallidas, 4 integraciones omitidas.
- [x] Ejecutar integración real cuando MySQL esté disponible. (verificado 2026-12-10 en base de pruebas; ver `backend/docs/evidencias/`)
- [X] Habilitar jerarquía, edición y restauración con `Categoria_padre_id` (migración 012) e historial en `HistorialCambios`.

## Frontend (UI)

- [X] Vista `FRONTEND/src/pages/categorias/categorias.html` con HTML fijo, estilos propios y lógica en módulo ES.
- [X] Servicio en `FRONTEND/src/services/` (único punto de `fetch`) para los endpoints de la spec.
- [X] Estados cargando / vacío / error / datos y paginación.
- [X] Errores 401/403/422/409 mostrados al usuario; 422 asociado a cada campo.
- [X] Restricción por rol en la ruta y en los botones (`data-roles`).
- [X] Diálogo de historial y restauración.
- [X] Prueba de humo en Chrome headless sin errores de JavaScript (`FRONTEND/docs/herramientas/prueba-humo-ui.js`), en escritorio y móvil.

## Fuera del alcance de v1

No son tareas de esta entrega de backend: dependen del frontend, de un servicio de correo o de una aprobación externa.

- Capturas de los casos de éxito con MySQL y datos reales (`FRONTEND/docs/pruebas-ui.md`, filas «pendiente BD»).
