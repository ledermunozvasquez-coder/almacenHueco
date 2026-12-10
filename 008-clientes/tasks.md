# Tasks — Clientes

- [x] Revisar Spec 008, SRS v1.0, esquema vigente, seed y cambios SQL documentados.
- [x] Implementar modelo y consultas parametrizadas para lista, búsqueda, detalle y relaciones.
- [x] Implementar servicios de edición física, borrado lógico y cambio de estado con confirmación de pedidos abiertos.
- [x] Conectar controladores, validaciones, JWT y autorización por rol.
- [x] Bloquear el alta y los campos sin persistencia segura, con errores explícitos.
- [x] Añadir pruebas de modelo, repositorio, servicio, rutas e integración opcional.
- [x] Documentar endpoints, límites del esquema y colección Postman.
- [X] Integrar la comprobación de cliente activo en pedidos (solo clientes activos) y ventas (409 `CLIENTE_INACTIVO`).
- [x] Ejecutar integración MySQL cuando exista una base de pruebas configurada. (verificado 2026-12-10 en base de pruebas; ver `backend/docs/evidencias/`)

Pruebas dirigidas: `node --test tests\clientes.*.test.js` — 11 aprobadas, 0 fallidas, 1 integración omitida. Regresión completa: `npm test` — 120 aprobadas, 0 fallidas y 8 integraciones omitidas. No se comprobó conexión real a MySQL.

## Frontend (UI)

- [X] Vista `FRONTEND/src/pages/clientes/clientes.html` con HTML fijo, estilos propios y lógica en módulo ES.
- [X] Servicio en `FRONTEND/src/services/` (único punto de `fetch`) para los endpoints de la spec.
- [X] Estados cargando / vacío / error / datos y paginación.
- [X] Errores 401/403/422/409 mostrados al usuario; 422 asociado a cada campo.
- [X] Restricción por rol en la ruta y en los botones (`data-roles`).
- [X] Segunda confirmación al inactivar con pedidos pendientes.
- [X] Prueba de humo en Chrome headless sin errores de JavaScript (`FRONTEND/docs/herramientas/prueba-humo-ui.js`), en escritorio y móvil.

## Fuera del alcance de v1

No son tareas de esta entrega de backend: dependen del frontend, de un servicio de correo o de una aprobación externa.

- Capturas de los casos de éxito con MySQL y datos reales (`FRONTEND/docs/pruebas-ui.md`, filas «pendiente BD»).
