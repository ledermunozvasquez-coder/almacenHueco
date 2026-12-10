# Tasks — Compras

- [x] Revisar `spec.md`, el SRS v1.0 disponible, `schema.sql` y `CAMBIOS.md`.
- [x] Implementar modelo y consultas parametrizadas para listado, búsqueda, detalle y periodo.
- [x] Implementar servicio/controlador/rutas con JWT, roles, permisos y validaciones.
- [x] Generar PDF individual y reporte mensual con datos físicos explícitos.
- [x] Bloquear alta/anulación cuando requieren campos o salvaguardas ausentes en el esquema.
- [x] Añadir pruebas de modelo, repositorio, servicio, rutas, PDF e integración opcional.
- [x] Documentar endpoints y agregar colección Postman.
- [x] Ejecutar suite completa después de los cambios de Spec 007 y registrar el resultado.
- [x] Ejecutar integración contra MySQL solo cuando exista una base de pruebas configurada. (verificado 2026-12-10 en base de pruebas; ver `backend/docs/evidencias/`)

Prueba dirigida ejecutada: `node --test tests\compras.*.test.js` — 14 pruebas totales, 13 aprobadas, 0 fallidas y 1 integración omitida. Regresión completa posterior a Specs 007–008: `npm test` — 120 aprobadas, 0 fallidas y 8 integraciones omitidas. No certifica conexión real a MySQL.

## Frontend (UI)

- [X] Vista `FRONTEND/src/pages/compras/compras.html` con HTML fijo, estilos propios y lógica en módulo ES.
- [X] Servicio en `FRONTEND/src/services/` (único punto de `fetch`) para los endpoints de la spec.
- [X] Estados cargando / vacío / error / datos y paginación.
- [X] Errores 401/403/422/409 mostrados al usuario; 422 asociado a cada campo.
- [X] Restricción por rol en la ruta y en los botones (`data-roles`).
- [X] Formulario con líneas dinámicas clonadas de `<template>`.
- [X] Descarga de PDF.
- [X] Prueba de humo en Chrome headless sin errores de JavaScript (`FRONTEND/docs/herramientas/prueba-humo-ui.js`), en escritorio y móvil.

## Fuera del alcance de v1

No son tareas de esta entrega de backend: dependen del frontend, de un servicio de correo o de una aprobación externa.

- Capturas de los casos de éxito con MySQL y datos reales (`FRONTEND/docs/pruebas-ui.md`, filas «pendiente BD»).
