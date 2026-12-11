# Ventas — Spec 011

> **Actualización 2026-12-10 (migración 012):** confirmación, edición de líneas y comprobante interno están implementados. Los precios incluyen IVA y el comprobante no es factura electrónica (DIAN fuera de v1). La venta a un cliente inactivo responde 409 `CLIENTE_INACTIVO`. Las menciones a `501` que queden más abajo describen el estado anterior a la migración 012; el código actual ya no responde `501`.

Base `/api/v1`; las respuestas JSON usan `{ ok, data, meta, error }`. Las
lecturas permiten JWT de Administrador o Vendedor. Los reportes requieren
Administrador con el permiso `Gestionar Ventas`.

## Endpoints implementados con datos físicos

| Método y ruta | Resultado |
|---|---|
| `GET /ventas?page&limit&q&estado&desde&hasta&cliente&fecha` | Lista ventas; búsqueda y filtros combinables. |
| `GET /ventas/:id` | Venta y detalle físico; devuelve `404` si no existe. |
| `GET /reportes/ventas?desde&hasta&cliente&estado&formato=pdf` | Reporte PDF usando datos existentes. |
| `GET /reportes/ventas?desde&hasta&cliente&estado&formato=xlsx&campos=codigo,total` | Exportación Excel de campos físicos permitidos. |

El reporte requiere rango `desde` y `hasta`; el límite de salida es 10 MiB.
El PDF es un reporte interno sin logo incorporado, no una factura electrónica
ni comprobante fiscal. Excel permite `id_venta`, `codigo`, `id_cliente`,
`cliente`, `documento_cliente`, `fecha`, `total`, `pago`, `saldo_pendiente`,
`tipo_transaccion`, `metodo_pago` y `estado`. Solicitar campos no almacenados
produce `422`.

## Escrituras y decisiones de negocio

| Método y ruta | Estado |
|---|---|
| `POST /ventas` | Crea una venta directa, su detalle y la salida/movimiento de inventario dentro de una transacción. |
| `PATCH /ventas/:id/confirmacion` | Confirma una venta activa. |
| `GET /ventas/:id/comprobante.pdf` | Comprobante interno PDF (no fiscal); precios con IVA incluido. |
| `POST /ventas/:id/productos` | Agrega una línea a una venta activa, descuenta inventario y recalcula el total. |
| `DELETE /ventas/:id/productos/:idProducto` | Quita la línea, devuelve inventario y recalcula el total. |
| `PATCH /ventas/:id/anulacion` | Anula con motivo en una transacción, restituye inventario y recupera la reserva si el pedido vinculado sigue abierto. |
| `POST /pedidos/:id/venta` | Factura el pedido una sola vez; calcula pagos/abonos, consume reservas y registra movimientos dentro de una transacción. |

La anulación se restringe a Administrador con permiso `Gestionar Ventas`.
La salida de inventario de ventas directas respeta las reservas existentes. La
facturación del pedido consume stock y reserva una sola vez; el registro de
envío no vuelve a descontar el inventario. Los abonos aprobados previos a la
facturación se reflejan al crear la venta; aprobaciones/anulaciones posteriores
actualizan el pago y saldo de la venta activa vinculada.

## Tablas y brechas del esquema

Consultas: `Ventas`, `Detalle_Venta`, `Clientes`, `Metodos_de_pago`, `Producto`,
`Inventario`, `Movimiento_Inventario`, `Pedidos` y `Abonos`.
La cabecera tiene `valor_total`, `pago`, `saldo_pendiente`, `tipo_transaccion`,
`estado`, `fecha_creacion`, cliente y método de pago. El detalle almacena
cantidad, precio unitario y precio total.

`Ventas.pedido_id` (expuesto como `id_pedido` en la respuesta) depende de la
migración 005; `Ventas.id_vendedor`,
`Ventas.motivo_anulacion` y `Producto.stock_reservado` dependen de la 011.
`Pedidos.metodo_pago` proviene de la migración 001, ya aplicada. Aplicar
manualmente la secuencia oficial de
[`../database/PLAN_EJECUCION_MIGRACIONES.md`](../database/PLAN_EJECUCION_MIGRACIONES.md)
antes de desplegar estas escrituras. `Ventas.subtotal`, `Ventas.iva` y
`Detalle_Venta.costo_unitario` no se inventan: tarifa/régimen tributario siguen
sin definición (TBD-03/TBD-04). No se ejecutó SQL ni se modificó la base real.

## Errores y pruebas

- `401`: JWT ausente o inválido.
- `403`: rol o permiso insuficiente.
- `404`: venta no encontrada.
- `413`: reporte mayor a 10 MiB.
- `422`: filtros, campos o contenido inválidos.
- `409`: cliente inactivo, venta no editable o stock insuficiente.

Pruebas dirigidas desde `backend/`:
`node --test tests\\venta.model.test.js tests\\ventas.*.test.js`.
La integración real está condicionada a `RUN_DB_INTEGRATION=1` y configuración
de una base de pruebas; MySQL no se ha comprobado.
