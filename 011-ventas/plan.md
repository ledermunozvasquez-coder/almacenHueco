# Plan tecnico — Spec 011: Ventas

**Rama:** `011-ventas`
**SRS disponible:** v1.0; la Spec detalla HU-95–HU-103
**Estado:** lecturas, reporte, venta directa basica, anulacion y facturacion de
pedidos tienen logica en codigo; cierre funcional y despliegue siguen pendientes.

## Alcance implementado en codigo

- Listado, detalle y reportes PDF/XLSX con los campos que existen fisicamente.
- Crear venta directa, registrar lineas y salida de inventario dentro de una
  transaccion.
- Anular venta con motivo y restaurar inventario dentro de una transaccion.
- Facturar pedido una sola vez, enlazar la venta y consumir reservas dentro de
  una transaccion.

La venta directa usa `Producto.precio_venta`; no demuestra el calculo de
precio/margen por tipo de cliente, IVA ni costo unitario historico solicitado
por la Spec. Confirmar venta, editar lineas y el comprobante interno estan
implementados; el comprobante fiscal (DIAN) queda fuera de v1 (Clarifications).

## Migraciones y despliegue

La secuencia pendiente requiere, como minimo, 003 (condicional), 004, 005, 006,
010 y 011 para relaciones de pedido, reserva de existencias, vendedor y
trazabilidad. La secuencia unica completa y sus comprobaciones se documentan en
[`../backend/database/PLAN_EJECUCION_MIGRACIONES.md`](../backend/database/PLAN_EJECUCION_MIGRACIONES.md).
No ejecutar SQL desde este plan; no repetir migraciones 001/002.

`Ventas.pedido_id` depende de 005; `Ventas.id_vendedor`, motivo de anulacion y
`Producto.stock_reservado` dependen de 011. Las columnas `subtotal`, `iva` y
`Detalle_Venta.costo_unitario` no se agregan en las migraciones pendientes.

## Decisiones no resueltas

- `TBD-03/TBD-04`: regimen fiscal, tasa de IVA y alcance legal del comprobante.
- Flujo de borrador/confirmacion y edicion de lineas antes de confirmar.
- La regla de precio/margen historico por tipo de cliente.

No presentar reportes internos como factura o comprobante legal. Ya no quedan
respuestas 501 en ventas.

## Verificacion

Las pruebas unitarias usan dependencias simuladas. No se ha ejecutado MySQL.
La venta directa, anulacion y facturacion no se consideran aceptacion de extremo
a extremo hasta ejecutar la suite de integracion en una base aislada `_test`
con migraciones aplicadas.

## Frontend (Atomic Design, vanilla)

- Vista: `FRONTEND/src/pages/ventas/ventas.html` (`.html` + `.css` + `.js`), montada con la plantilla `templates/panel` (o `autenticacion` / `tienda` en vistas públicas).
- Datos: servicio de `FRONTEND/src/services/`; `http.js` es el único punto con `fetch`, añade el Bearer y desempaqueta `{ ok, data, meta, error }`.
- Listados: organismo `tabla-datos` (filas clonadas de `<template>`); filtros con `barra-filtros`; altas y ediciones en `<dialog>` fijos con `formulario-entidad`; confirmaciones con `dialogo`.
- Seguridad: ruta protegida por sesión y rol (`montarPanel({ roles })`), botones restringidos con `data-roles`; el JWT no aparece en el DOM ni en la consola.
