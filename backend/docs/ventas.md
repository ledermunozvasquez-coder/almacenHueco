# Ventas — Spec 011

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
produce `501`.

## Rutas registradas, pendientes de esquema/decisión

| Método y ruta | Estado |
|---|---|
| `POST /ventas` | `501`: faltan subtotal, IVA, costo unitario, stock verificable y decisión tributaria. |
| `PATCH /ventas/:id/confirmacion` | `501`: inventario no puede comprobar disponibilidad segura con el esquema actual. |
| `GET /ventas/:id/comprobante.pdf` | `501`: alcance fiscal pendiente TBD-03/TBD-04 y faltan campos del documento. |
| `POST /ventas/:id/productos` | `501`: falta ciclo de borrador y stock verificable. |
| `DELETE /ventas/:id/productos/:idProducto` | `501`: falta estado de borrador y soporte de existencias reservadas. |
| `PATCH /ventas/:id/anulacion` | `501`: falta motivo/auditoría y no se puede revertir inventario con seguridad. |
| `POST /pedidos/:id/venta` | `501`: falta vínculo venta-pedido, saldo/método de pago físico y prevención de doble descuento. |

La anulación se restringe a Administrador con permiso `Gestionar Ventas`.
Las escrituras válidas devuelven `501 ESQUEMA_VENTAS_PENDIENTE` con los datos
faltantes; no modifican tablas ni inventario.

## Tablas y brechas del esquema

Consultas: `Ventas`, `Detalle_Venta`, `Clientes`, `Metodos_de_pago` y `Producto`.
La cabecera tiene `valor_total`, `pago`, `saldo_pendiente`, `tipo_transaccion`,
`estado`, `fecha_creacion`, cliente y método de pago. El detalle almacena
cantidad, precio unitario y precio total.

Las propuestas están versionadas en
[`003_productos_inventario.sql`](../database/migraciones/003_productos_inventario.sql)
y [`006_ventas.sql`](../database/migraciones/006_ventas.sql), pendientes de
aprobación y aplicación. Faltan `Ventas.subtotal`, `Ventas.iva`, `Ventas.id_vendedor`,
`Ventas.id_pedido`, `Ventas.motivo_anulacion`, `Detalle_Venta.costo_unitario`
y `Producto.stock_reservado`. `Pedidos` carece de `saldo` y `metodo_pago`.
las propuestas correspondientes están en `backend/database/CAMBIOS.md`; no se
han aprobado ni aplicado. La tarifa y régimen fiscal permanecen sin definir
(TBD-03/TBD-04). `schema.sql` y `seed.sql` no se modificaron; las propuestas
permanecen pendientes en `backend/database/CAMBIOS.md`.

## Errores y pruebas

- `401`: JWT ausente o inválido.
- `403`: rol o permiso insuficiente.
- `404`: venta no encontrada.
- `413`: reporte mayor a 10 MiB.
- `422`: filtros, campos o contenido inválidos.
- `501`: operación dependiente de datos/decisiones pendientes.

Pruebas dirigidas desde `backend/`:
`node --test tests\\venta.model.test.js tests\\ventas.*.test.js`.
La integración real está condicionada a `RUN_DB_INTEGRATION=1` y configuración
de una base de pruebas; MySQL no se ha comprobado.
