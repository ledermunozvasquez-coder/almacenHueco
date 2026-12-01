# Tareas — Spec 005 Productos y existencias

- [x] Revisar Spec 005, SRS disponible, esquema físico y cambios SQL pendientes.
- [x] Crear la representación de producto sin ORM ni campos de costo expuestos.
- [x] Implementar consultas parametrizadas para catálogo, listado, detalle, sin ventas, ventas semanales y alertas físicas.
- [x] Centralizar entradas, ajustes permitidos y consultas de kardex en el servicio de inventario transaccional.
- [x] Implementar servicios, controlador, validaciones, permisos y rutas REST.
- [x] Registrar las rutas en `src/routes/index.js`.
- [x] Mantener bloqueadas con error explícito las funciones dependientes de cambios SQL pendientes.
- [x] Agregar pruebas de modelo, repositorios, servicios, rutas e integración condicional.
- [x] Documentar endpoints, límites, escenarios y colección Postman.
- [x] Ejecutar pruebas dirigidas: 21 aprobadas, 0 fallidas, 1 integración omitida.
- [x] Ejecutar suite completa: 79 aprobadas, 0 fallidas, 5 integraciones omitidas; comprobar sintaxis y formato.
- [ ] Ejecutar prueba de integración y comprobar MySQL cuando las credenciales estén disponibles.
- [ ] Obtener aprobación y aplicar cambios físicos antes de habilitar los endpoints bloqueados.
