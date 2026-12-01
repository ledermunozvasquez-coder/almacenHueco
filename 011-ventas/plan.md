# Plan técnico — Spec 011: Ventas

**Rama prevista**: `011-ventas`
**SRS disponible**: v1.0; la Spec detalla HU-95–HU-103.
**Estado**: consultas y reportes físicos implementados; escrituras bloqueadas
por brechas del esquema y decisiones tributarias.

## Alcance implementado

- Listado paginado de ventas y filtros combinables por texto, cliente, fecha,
  rango de fecha y estado.
- Detalle de venta con líneas físicas.
- Reporte PDF y Excel sobre valores físicos existentes, con límite de 10 MiB.
- Autenticación y autorización de lectura para Administrador/Vendedor; el
  reporte requiere Administrador con permiso `Gestionar Ventas`.
- Validaciones y pruebas unitarias con repositorios simulados.

Las rutas para crear, confirmar, agregar/quitar productos, anular, obtener
comprobante y facturar pedido están conectadas y validan entradas, pero
responden `501 ESQUEMA_VENTAS_PENDIENTE` cuando son válidas. No se simulan
escrituras de inventario ni se presenta un comprobante como factura legal.

## Tablas físicas y relaciones

Las consultas usan `Ventas`, `Detalle_Venta`, `Clientes`, `Metodos_de_pago` y
`Producto`. Usan `Ventas.Clientes_id`, `Ventas.Metodos_de_pago_id`,
`Detalle_Venta.Ventas_id` y `Detalle_Venta.Producto_id`.

El total reportado procede de `Ventas.valor_total`; la fecha consultada es
`Ventas.fecha_creacion`. Subtotal, IVA, vendedor, pedido vinculado, costo
unitario de detalle y motivo de anulación no se exponen como datos disponibles.

## Bloqueos y decisiones pendientes

Las propuestas de columnas para `Ventas` y `Detalle_Venta` están documentadas
en `backend/database/CAMBIOS.md` y versionadas en
`backend/database/migraciones/006_ventas.sql`; dependen de la migración 003 de
producto/inventario. No se aplican sin aprobación. El inventario central
tampoco puede registrar salidas seguras mientras `Producto.stock_reservado`
no exista. Facturar pedidos requiere además saldo y método de pago persistidos.

`TBD-03/TBD-04` mantiene pendiente definir régimen tributario, tarifa de IVA y
alcance legal del comprobante. No se inventan porcentajes ni condiciones
fiscales. El servicio central de inventario ya implementa salidas directas y
consumo de reservas, pero el endpoint de ventas no las invoca hasta disponer de
la migración 003 aprobada/aplicada y de los campos de venta. `schema.sql` y
`seed.sql` no se modificaron; `CAMBIOS.md` mantiene la trazabilidad de las
propuestas, que no se han aplicado.

## Verificación

Pruebas dirigidas:
`node --test tests\\venta.model.test.js tests\\ventas.*.test.js`.
La integración MySQL está preparada y se omite si `RUN_DB_INTEGRATION` no es
`1`; no se ha verificado conexión real.
