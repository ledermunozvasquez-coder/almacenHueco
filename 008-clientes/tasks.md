# Tasks — Clientes

- [x] Revisar Spec 008, SRS v1.0, esquema vigente, seed y cambios SQL documentados.
- [x] Implementar modelo y consultas parametrizadas para lista, búsqueda, detalle y relaciones.
- [x] Implementar servicios de edición física, borrado lógico y cambio de estado con confirmación de pedidos abiertos.
- [x] Conectar controladores, validaciones, JWT y autorización por rol.
- [x] Bloquear el alta y los campos sin persistencia segura, con errores explícitos.
- [x] Añadir pruebas de modelo, repositorio, servicio, rutas e integración opcional.
- [x] Documentar endpoints, límites del esquema y colección Postman.
- [ ] Integrar la comprobación de cliente activo al implementar pedidos y ventas (Specs 009/011).
- [ ] Ejecutar integración MySQL cuando exista una base de pruebas configurada.

Pruebas dirigidas: `node --test tests\clientes.*.test.js` — 11 aprobadas, 0 fallidas, 1 integración omitida. Regresión completa: `npm test` — 120 aprobadas, 0 fallidas y 8 integraciones omitidas. No se comprobó conexión real a MySQL.
