# Tareas — Spec 011: Ventas

Las tareas con [x] reflejan logica presente en codigo, no una prueba contra
MySQL. La base real no se modifico.

## Consultas y reportes

- [x] Listado, filtros y detalle con lineas fisicas.
- [x] Reportes PDF/XLSX de campos almacenados y limite de tamano.
- [x] Validaciones, JWT, roles y permiso de reporte.
- [x] Verificar consultas contra MySQL con las migraciones aplicadas. (verificado 2026-12-10 en base de pruebas; ver `backend/docs/evidencias/`)

## Escrituras

- [x] Crear venta directa, detalle, inventario y movimientos en transaccion.
- [X] Calcular margenes/tarifas e IVA segun la decision de negocio: precio de venta
  con IVA incluido calculado en la spec 005 (`precio_venta`).
- [x] Anular venta con motivo y restaurar inventario transaccionalmente.
- [x] Facturar pedido una sola vez, enlazar pedido/venta y consumir reservas.
- [x] Aplicar migraciones 005, 006 y 011 (ademas de prerrequisitos) y validar
  contra MySQL. (verificado 2026-12-10 en base de pruebas; ver `backend/docs/evidencias/`)
- [X] Implementar confirmacion de venta (`PATCH /ventas/:id/confirmacion`).
- [X] Definir e implementar edicion de lineas (`POST/DELETE
  /ventas/:id/productos`) en un flujo de borrador aprobado.
- [X] Resolver TBD-03/TBD-04: precios con IVA incluido y comprobante interno
  (`/ventas/:id/comprobante.pdf`); la factura DIAN queda fuera de v1.

## Entrega

- [x] Documentar limites y rutas en `backend/docs/ventas.md`.
- [x] Actualizar coleccion Postman con rutas y payloads actuales.
- [x] Ejecutar pruebas de integracion MySQL en base aislada `_test`. (verificado 2026-12-10 en base de pruebas; ver `backend/docs/evidencias/`)

## Frontend (UI)

- [X] Vista `FRONTEND/src/pages/ventas/ventas.html` con HTML fijo, estilos propios y lógica en módulo ES.
- [X] Servicio en `FRONTEND/src/services/` (único punto de `fetch`) para los endpoints de la spec.
- [X] Estados cargando / vacío / error / datos y paginación.
- [X] Errores 401/403/422/409 mostrados al usuario; 422 asociado a cada campo.
- [X] Restricción por rol en la ruta y en los botones (`data-roles`).
- [X] Formulario con líneas y precio por producto.
- [X] Descarga del comprobante interno.
- [X] Prueba de humo en Chrome headless sin errores de JavaScript (`FRONTEND/docs/herramientas/prueba-humo-ui.js`), en escritorio y móvil.

## Revisión de integración frontend–backend

- [X] Agregar y quitar productos desde el detalle de una venta activa (HU-96, HU-97).
- [X] Corregir la respuesta anidada (`data.data`) al confirmar, agregar y quitar productos.
- [X] Prueba en Chrome contra la API real con MariaDB.

## Fuera del alcance de v1

No son tareas de esta entrega: dependen de un servicio de correo o de una aprobación externa.

- Adjuntar decision de negocio/fiscal y evidencia de integracion.
