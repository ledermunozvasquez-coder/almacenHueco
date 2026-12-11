# Tareas — Spec 005 Productos y existencias

- [x] Revisar Spec 005, SRS disponible, esquema físico y cambios SQL pendientes.
- [x] Crear la representación de producto sin ORM ni campos de costo expuestos.
- [x] Implementar consultas parametrizadas para catálogo, listado, detalle, sin ventas, ventas semanales y alertas físicas.
- [x] Centralizar entradas, ajustes permitidos y consultas de kardex en el servicio de inventario transaccional.
- [x] Implementar servicios, controlador, validaciones, permisos y rutas REST.
- [x] Registrar las rutas en `src/routes/index.js`.
- [x] Mantener bloqueadas con error explícito las funciones dependientes de cambios SQL pendientes (sustituido el 2026-12-10 por la implementación con la migración 012).
- [x] Agregar pruebas de modelo, repositorios, servicios, rutas e integración condicional.
- [x] Documentar endpoints, límites, escenarios y colección Postman.
- [x] Ejecutar pruebas dirigidas: 21 aprobadas, 0 fallidas, 1 integración omitida.
- [x] Ejecutar suite completa: 79 aprobadas, 0 fallidas, 5 integraciones omitidas; comprobar sintaxis y formato.
- [x] Ejecutar prueba de integración y comprobar MySQL cuando las credenciales estén disponibles. (verificado 2026-12-10 en base de pruebas; ver `backend/docs/evidencias/`)
- [X] Habilitar alta, edición, imágenes, eliminación y ajustes con la migración 012 (ya no responden 501).

## Frontend (UI)

- [X] Vista `FRONTEND/src/pages/productos/productos.html` con HTML fijo, estilos propios y lógica en módulo ES.
- [X] Servicio en `FRONTEND/src/services/` (único punto de `fetch`) para los endpoints de la spec.
- [X] Estados cargando / vacío / error / datos y paginación.
- [X] Errores 401/403/422/409 mostrados al usuario; 422 asociado a cada campo.
- [X] Restricción por rol en la ruta y en los botones (`data-roles`).
- [X] Catálogo público (`pages/catalogo`).
- [X] Diálogos de ajuste, imágenes y movimientos.
- [X] Prueba de humo en Chrome headless sin errores de JavaScript (`FRONTEND/docs/herramientas/prueba-humo-ui.js`), en escritorio y móvil.

## Revisión de integración frontend–backend

- [X] Sección «Sugeridos para inactivar» con los productos sin ventas (HU-36).
- [X] Corregir `GET /productos/sin-ventas`: devuelve código, referencia, talla y color.
- [X] Prueba en Chrome contra la API real con MariaDB.
