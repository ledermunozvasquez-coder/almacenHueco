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
- [ ] Ejecutar integración MySQL cuando exista una base de pruebas accesible.
- [ ] Esperar aprobación y backfill de atributos físicos antes de habilitar operaciones bloqueadas.
