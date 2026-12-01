# Tasks — Compras

- [x] Revisar `spec.md`, el SRS v1.0 disponible, `schema.sql` y `CAMBIOS.md`.
- [x] Implementar modelo y consultas parametrizadas para listado, búsqueda, detalle y periodo.
- [x] Implementar servicio/controlador/rutas con JWT, roles, permisos y validaciones.
- [x] Generar PDF individual y reporte mensual con datos físicos explícitos.
- [x] Bloquear alta/anulación cuando requieren campos o salvaguardas ausentes en el esquema.
- [x] Añadir pruebas de modelo, repositorio, servicio, rutas, PDF e integración opcional.
- [x] Documentar endpoints y agregar colección Postman.
- [x] Ejecutar suite completa después de los cambios de Spec 007 y registrar el resultado.
- [ ] Ejecutar integración contra MySQL solo cuando exista una base de pruebas configurada.

Prueba dirigida ejecutada: `node --test tests\compras.*.test.js` — 14 pruebas totales, 13 aprobadas, 0 fallidas y 1 integración omitida. Regresión completa posterior a Specs 007–008: `npm test` — 120 aprobadas, 0 fallidas y 8 integraciones omitidas. No certifica conexión real a MySQL.
