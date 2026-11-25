# Plan Técnico — Spec 009: Pedidos

**Rama**: `009-pedidos`  
**SRS**: §4.9 Pedidos (HU-67 – HU-79)  
**Constitución**: Principios I–VII aplicables  
**Estado**: Plan para revisión

## 1. Alcance

Implementar la gestión de pedidos de clientes: creación, separación de inventario, cambio de estados, listado, búsqueda, detalle, anulación, PDF, envío por transportadora, informe de pedidos y tarea programada de anulación automática a las 24 horas.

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

## 3. Dependencias de módulos compañeros (no implementar)

| Módulo | Contrato necesario | Estado |
|--------|-------------------|--------|
| 005-productos | `GET /api/v1/productos` (precio según tipo de cliente, stock disponible, stock_reservado), `GET /api/v1/productos/:id` | Pendiente |
| 008-clientes | `GET /api/v1/clientes` (tipo, vendedor asignado, estado), `GET /api/v1/clientes/:id` | Pendiente |
| 003-gestion-acceso | `authenticateToken`, `requirePermission`, `req.usuario` | Pendiente |

## 4. Cambios de base de datos (`backend/database/CAMBIOS.md`)

Columnas nuevas en `Pedidos`: `metodo_pago`, `fecha_confirmacion`, `subtotal`, `iva`, `total`, `total_abonado`, `saldo`, `requiere_envio`, `transportadora`, `numero_guia`, `motivo_anulacion`.  
Columnas nuevas en `Detalle_pedido`: restricción `UNIQUE(Pedidos_id, Producto_id)`.  
Columnas nuevas en `Producto`: `stock_reservado` (requiere coordinación con Spec 005).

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

## 7. Transacciones

Operaciones que modifican varias tablas se ejecutan en transacción:
- Crear pedido: Pedidos + Detalle_pedido + Producto.stock_reservado + Movimiento_Inventario
- Agregar producto a pedido: Detalle_pedido + Producto.stock_reservado
- Quitar producto de pedido: Detalle_pedido + Producto.stock_reservado
- Anular pedido: Pedidos + Detalle_pedido + Producto.stock_reservado + Movimiento_Inventario
