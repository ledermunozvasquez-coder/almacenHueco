# Migraciones de base de datos

Las migraciones se versionan por orden y se ejecutan manualmente tras revisión,
respaldo y aprobación. Ninguna migración se carga desde la aplicación ni desde
los scripts de `package.json`. No ejecutar `schema.sql` sobre una base existente:
ese archivo contiene `DROP DATABASE`.

## 001 — Roles y permisos

Archivo: `001_roles_permisos.sql`

Resuelve campos ausentes para roles y permisos, fechas con precisión de
modificación y la bitácora requerida por Spec 001. Está propuesta, no aplicada.

Antes de aprobarla, confirmar las decisiones anotadas en el encabezado SQL:
estado inicial de registros existentes, tipos JSON y estructura de la bitácora,
retención, y aceptación de fechas existentes convertidas a medianoche. Aplicar
solo con respaldo y con la versión de la aplicación coordinada; el código de
escritura de roles requiere estas columnas y `HistorialCambios`.

## 002 — Token de recuperación

Archivo: `002_token_recuperacion.sql`

Propone almacenamiento para los tokens de un solo uso con fecha de expiración
de Spec 003. No se aplica automáticamente ni habilita por sí sola el envío del
correo. Antes de ejecutarla, aprobar el borrado en cascada y definir si emitir un
nuevo enlace invalida tokens previos. El transporte de correo continúa sujeto a
TBD-02.

## 003 — Producto e inventario

Archivo: `003_productos_inventario.sql`

Propone los atributos de catálogo y reservas de Spec 005 usados también por
pedidos/ventas. El backfill de SKU, precios y reservas existentes debe definirse
antes de ejecutar. `Inventario.cantidad` sigue siendo el stock físico.

Tras aplicar 003/004 y cargar los datos semilla, ejecutar manualmente
`003b_reconciliar_stock_reservado.sql`, revisar su consulta de verificación y
confirmar que ninguna reserva supere el stock físico. No habilitar operaciones
de stock mientras `Producto.stock_reservado` contenga NULL o el backfill no haya
sido validado.

## 004 — Pedidos

Archivo: `004_pedidos.sql`

Propone los campos funcionales de pedido trazados en `CAMBIOS.md` y la relación
opcional al crédito. Antes de ejecutar, resolver duplicados en
`Detalle_pedido(Pedidos_id, Producto_id)` y acordar el backfill de importes y
estados. No cubre el valor del flete ni calcula IVA.

## 005 — Créditos y abonos

Archivo: `005_creditos_abonos.sql`

Propone los campos de créditos/abonos y la relación de abonos con pedido/cliente.
Requiere plan de backfill; TBD-07 sigue bloqueando políticas de cupo e intereses,
y la aplicación del saldo a favor/devolución al anular pedidos requiere decisión.

## 006 — Ventas

Archivo: `006_ventas.sql`

Propone atributos de cabecera y detalle de venta trazados en `CAMBIOS.md`.
No define cálculo tributario, comprobante fiscal ni backfills históricos;
TBD-03/TBD-04 siguen pendientes.
