# Plan Técnico — Spec 009: Pedidos

**Rama**: `009-pedidos`
**SRS**: v1.0 disponible; la Spec detalla HU-67 – HU-79
**Constitución**: Principios I–VII aplicables
**Estado**: Implementación parcial; las operaciones que requieren columnas
pendientes responden `501`. La propuesta `backend/database/migraciones/004_pedidos.sql`
está preparada, no aprobada ni aplicada.

## 1. Alcance

Implementar las lecturas que el esquema físico permite (listado, búsqueda y detalle) y exponer los endpoints previstos por la Spec. Las operaciones que requieren datos de pago, reservas, auditoría o identidad de cliente no se simulan: responden con error explícito hasta aprobar los cambios de esquema. No se altera `schema.sql` ni `seed.sql`.

## 2. Endpoints (13 únicos + 1 tarea programada)

| # | Método | Ruta | HU | Prioridad |
|---|--------|------|----|-----------|
| 1 | POST | `/api/v1/pedidos` | HU-67 | P1 |
| 2 | POST | `/api/v1/clientes/me/pedidos` | HU-68 | P1 |
| 3 | POST | `/api/v1/pedidos/:id/productos` | HU-69 | P1 |
| 4 | DELETE | `/api/v1/pedidos/:id/productos/:idProducto` | HU-70 | P2 |
| 5 | PATCH | `/api/v1/pedidos/:id/estado` | HU-71 | P1 |
| 6 | GET | `/api/v1/pedidos?page&limit&estado&q&desde&hasta&cliente` | HU-72, HU-73 | P1, P2 |
| 7 | GET | `/api/v1/clientes/me/pedidos` | HU-72 | P1 |
| 8 | GET | `/api/v1/pedidos/:id` | HU-74 | P2 |
| 9 | PATCH | `/api/v1/pedidos/:id/anulacion` | HU-75 | P1 |
| 10 | GET | `/api/v1/pedidos/:id/pdf` | HU-76 | P2 |
| 11 | GET | `/api/v1/pedidos/por-vencer?horas=2` | HU-77 | P1 |
| 12 | PATCH | `/api/v1/pedidos/:id/envio` | HU-78 | P2 |
| 13 | GET | `/api/v1/reportes/pedidos?desde&hasta&formato` | HU-79 | P3 |

**Tarea programada (HU-77)**: ejecutar cada 5 minutos para anular pedidos confirmados sin crédito con saldo pendiente cuyo vencimiento de 24h expiró.

## 3. Dependencias de módulos

| Módulo | Contrato necesario | Estado |
|--------|-------------------|--------|
| 005-productos | Catálogo/precios y servicio central de inventario | Reserva/liberación/salida central implementadas; requieren migración 003 y backfill de reservas antes de uso |
| 008-clientes | Cliente, tipo y estado | Consultas/estado físico implementados; falta relación a `Usuario`, dirección y autorización |
| 003-gestion-acceso | JWT y `req.usuario` | Implementado; el portal propio no puede mapear identidad a `Clientes` |

## 4. Cambios de base de datos (`backend/database/CAMBIOS.md`)

La propuesta de `CAMBIOS.md` está versionada en
`backend/database/migraciones/004_pedidos.sql` y depende de la migración 003 de
producto/inventario. Ambas siguen pendientes de aprobación/aplicación. Entre
las dependencias: `Pedidos.metodo_pago`, `fecha_confirmacion`, `subtotal`,
`iva`, `total`, `total_abonado`, `saldo`, `requiere_envio`, `transportadora`,
`numero_guia`, `motivo_anulacion`; índice único
`Detalle_pedido(Pedidos_id, Producto_id)`; `Producto.stock_reservado`.

Además, el esquema no vincula `Abonos` con pedidos ni vincula `Clientes` con
`Usuario`, así que no puede sostener el portal propio ni conciliación de abonos
por pedido. La cardinalidad y el backfill del vínculo cliente-cuenta siguen
pendientes.

Columnas reutilizadas del SQL original: `id`, `codigo`, `fecha_pedido`, `fecha_vencimiento` (mapeado a vencimiento de pago), `Usuario_id` (mapeado a vendedor), `Clientes_id`, `estado`, `fecha_creacion`, `fecha_actualizacion`, `observaciones`.

## 5. Reglas de negocio (RN-)

- **RN-14**: Al crear el pedido los productos se separan (stock reservado); producto repetido actualiza cantidad; no se separan más unidades que disponibles.
- **RN-15**: Pedido confirmado sin crédito no pagado en 24h se anula automáticamente y productos vuelven al stock.
- **RN-16**: Solo se agregan o quitan productos en pedidos pendientes o en preparación.
- **RN-17**: Pedidos a crédito suman al saldo del crédito del cliente y no tienen vencimiento de 24h.

## 6. TBD pendientes (no inventar valores)

| ID | Qué falta | Impacto |
|----|-----------|---------|
| TBD-02 | Mecanismo de notificaciones al correo | Notificaciones registradas pero no implementadas como envío real |
| FR-026 | Tiempo máximo pedido pagado sin recoger; quién paga el flete | Afecta lógica de envío y anulación automática |

## 7. Transacciones requeridas (pendientes del esquema)

Una vez aprobados y desplegados los campos/restricciones faltantes, las operaciones que modifican varias tablas deberán ejecutarse en una transacción:
- Crear pedido: Pedidos + Detalle_pedido + Producto.stock_reservado + Movimiento_Inventario
- Agregar producto a pedido: Detalle_pedido + Producto.stock_reservado
- Quitar producto de pedido: Detalle_pedido + Producto.stock_reservado
- Anular pedido: Pedidos + Detalle_pedido + Producto.stock_reservado + Movimiento_Inventario

**Estado actual**: no se ejecutan estas escrituras porque no existe una forma física de guardar reservas, método de pago, saldos y auditoría de cancelación de modo coherente. No se usa `Inventario.cantidad` como si fuera stock disponible.

## 8. Resultado implementado y verificación

- Implementados con esquema actual: `GET /pedidos` (filtros/paginación) y `GET /pedidos/:id`.
- Las respuestas derivan `total` de la suma de `Detalle_pedido.precio_total` y explicitan en `meta` que método de pago, saldo, fecha de confirmación, envío y otras columnas no están disponibles.
- Los demás endpoints enumerados existen y validan solicitudes; las escrituras y reportes no soportados devuelven `501 ESQUEMA_PEDIDOS_PENDIENTE`.
- PDF de pedido, alerta/tarea de vencimiento, notificaciones y reportes completos requieren datos ausentes o decisiones pendientes; no se ofrecen como terminados.
- Pruebas unitarias con repositorios simulados; integración MySQL omitida hasta disponer de una base de pruebas.
