# Pedidos — Spec 009

Base URL: `/api/v1`. Respuestas JSON usan `{ ok, data, meta, error }`. Las lecturas de bodega requieren JWT de Administrador o Vendedor; los reportes requieren Administrador. La integración con el portal autenticado de clientes no puede resolver el cliente propietario mientras `Clientes` no esté relacionado con `Usuario`.

## Endpoints

| Método y ruta | Estado actual |
|---|---|
| `GET /pedidos?page&limit&estado&q&desde&hasta&cliente` | Disponible: lista y busca usando `Pedidos`, `Clientes`, `Usuario` y `Detalle_pedido`. |
| `GET /pedidos/:id` | Disponible: detalle físico y líneas de producto. |
| `POST /pedidos` | Validación disponible; devuelve `501 ESQUEMA_PEDIDOS_PENDIENTE` porque faltan pago, saldos y reservas seguras. |
| `POST /clientes/me/pedidos` | `501`: falta relación `Clientes.Usuario_id` y consentimiento persistible. |
| `GET /clientes/me/pedidos` | `501`: no se puede asociar el usuario autenticado a un cliente de forma verificable. |
| `POST /pedidos/:id/productos` | `501`: falta stock reservado y unicidad de línea por producto. |
| `DELETE /pedidos/:id/productos/:idProducto` | `501`: no se puede liberar una reserva que el esquema no persiste. |
| `PATCH /pedidos/:id/estado` | `501`: faltan fechas, saldos y operaciones transaccionales de inventario. |
| `PATCH /pedidos/:id/anulacion` | `501`: faltan motivo de anulación, reservas y vínculo de abonos. |
| `GET /pedidos/:id/pdf` | `501`: faltan total, abonos y saldo requeridos para un comprobante completo. |
| `GET /pedidos/por-vencer?horas=2` | `501`: sin método de pago/saldo no se pueden excluir pagados y créditos de forma fiable. |
| `PATCH /pedidos/:id/envio` | Validación disponible; devuelve `501` por falta de columnas de envío y decisión de flete. |
| `GET /reportes/pedidos?desde&hasta&formato` | Validación disponible; devuelve `501` porque faltan confirmación y motivo para las métricas requeridas. |

Errores de validación devuelven `422`; pedidos inexistentes devuelven `404`; falta de autenticación/permisos devuelve `401`/`403`. Los bloqueos de esquema usan respuesta `501` con `details.operacion` y `details.pendientes`.

## Datos físicos expuestos

La tabla `Pedidos` sí almacena código, fecha del pedido, estado, vencimiento, fecha de registro, observaciones, cliente y usuario/vendedor. `Detalle_pedido` almacena producto, cantidad, precio unitario y precio total. El total que se informa en listados/detalle es la suma de las líneas y se identifica en `meta.total_origen`; no se presenta como un total de cabecera persistido.

El esquema no contiene `Pedidos.metodo_pago`, `fecha_confirmacion`, `subtotal`, `iva`, `total`, `total_abonado`, `saldo`, campos de envío ni motivo de anulación; tampoco tiene `Producto.stock_reservado`, restricción única de producto por pedido, relación entre clientes y usuarios, ni FK de `Abonos` al pedido. No se interpreta `Inventario.cantidad` como existencia disponible ni se ejecutan escrituras ficticias.

Las propuestas de producto/inventario y pedidos están versionadas en
[`003_productos_inventario.sql`](../database/migraciones/003_productos_inventario.sql)
y [`004_pedidos.sql`](../database/migraciones/004_pedidos.sql), pendientes de
aprobación y aplicación. No se modificaron `schema.sql` ni `seed.sql`. FR-026 sobre tiempo de almacenamiento
de pedidos pagados y responsabilidad del flete continúa sin aclarar.

El servicio central de inventario ya contiene operaciones transaccionales de
reserva, liberación y salida; aún no están conectadas a los endpoints de pedidos
porque requieren aprobar las migraciones, ejecutar el backfill
`003b_reconciliar_stock_reservado.sql` después de la carga de datos y desplegar
los campos de pedido.

## Pruebas

Desde `backend/`, ejecutar `npm test`. Las pruebas unitarias usan repositorios simulados; la integración contra MySQL solo corre con `RUN_DB_INTEGRATION=1` y configuración de base de pruebas. MySQL no se ha verificado.
