# Plan Técnico — Spec 011: Ventas

**Rama**: `011-ventas`  
**SRS**: §4.11 Ventas (HU-95 – HU-103)  
**Constitución**: Principios I–VII aplicables  
**Estado**: Plan para revisión

## 1. Alcance

Implementar la gestión de ventas: venta directa en bodega con pago inmediato, facturación de pedidos pagados, precios por margen (mayorista 20%, detal 25%), IVA configurable, comprobante en PDF, consulta, anulación y exportación. Incluye conversión de pedidos en ventas.

## 2. Endpoints (10 únicos)

| # | Método | Ruta | HU | Prioridad |
|---|--------|------|----|-----------|
| 1 | POST | `/api/v1/ventas` | HU-95 | P1 |
| 2 | PATCH | `/api/v1/ventas/:id/confirmacion` | HU-95 | P1 |
| 3 | GET | `/api/v1/ventas/:id/comprobante.pdf` | HU-95 | P1 |
| 4 | POST | `/api/v1/ventas/:id/productos` | HU-96 | P1 |
| 5 | DELETE | `/api/v1/ventas/:id/productos/:idProducto` | HU-97 | P2 |
| 6 | GET | `/api/v1/ventas?page&limit&desde&hasta&cliente&estado&q&cliente&fecha` | HU-98, HU-99 | P1, P2 |
| 7 | GET | `/api/v1/reportes/ventas?desde&hasta&cliente&formato&campos` | HU-100, HU-102 | P2, P3 |
| 8 | PATCH | `/api/v1/ventas/:id/anulacion` | HU-101 | P1 |
| 9 | GET | `/api/v1/ventas/:id` | HU-102 | P3 |
| 10 | POST | `/api/v1/pedidos/:id/venta` | HU-103 | P1 |

## 3. Dependencias de módulos compañeros (no implementar)

| Módulo | Contrato necesario | Estado |
|--------|-------------------|--------|
| 005-productos | `GET /api/v1/productos` (precio según tipo de cliente, stock disponible), `GET /api/v1/productos/:id` | Pendiente |
| 008-clientes | `GET /api/v1/clientes` (tipo, vendedor asignado, estado), `GET /api/v1/clientes/:id` | Pendiente |
| 009-pedidos | `GET /api/v1/pedidos/:id` (saldo, estado, metodo_pago), ya implementado | Disponible |
| 003-gestion-acceso | `authenticateToken`, `requirePermission`, `req.usuario` | Pendiente |

## 4. Cambios de base de datos (`backend/database/CAMBIOS.md`)

Columnas nuevas en `Ventas`: `subtotal`, `iva`, `id_vendedor`, `id_pedido`.  
Columnas nuevas en `Detalle_Venta`: `costo_unitario`.  
Columnas reutilizadas: `id`, `codigo`, `valor_total` (total), `pago`, `saldo_pendiente`, `fecha_creacion`, `fecha_actualizacion`, `tipo_transaccion` (metodo_pago), `estado`, `Clientes_id`, `Metodos_de_pago_id`, `Credito_id`, `Detalle_Venta.id`, `cantidad`, `precio_unitario`, `precio_total` (subtotal), `Ventas_id`, `Producto_id`.

## 5. Reglas de negocio (RN-)

- **RN-22**: Precio unitario según tipo de cliente; IVA con tarifa configurada (pendiente TBD-04); total calculado por servidor.
- **RN-23**: Solo se agregan o quitan productos de una venta en proceso; al confirmar se descuentan existencias; al anular se devuelven.

## 6. TBD pendientes (no inventar valores)

| ID | Qué falta | Impacto |
|----|-----------|---------|
| TBD-03 / TBD-04 / FR-014 | Régimen tributario e IVA aplicable | `iva` calculado pendiente de definición de tarifa |

## 7. Transacciones

Operaciones que modifican varias tablas se ejecutan en transacción:
- Crear venta: Ventas + Detalle_Venta + Inventario.cantidad (al confirmar)
- Confirmar venta: Inventario.cantidad descuento + Movimientos
- Anular venta: Ventas.estado + Inventario.cantidad devolución
- Facturar pedido: Pedidos + Ventas + Detalle_Venta

## 8. Inventario en ventas

- Al confirmar una venta: se descuenta `Inventario.cantidad` (una sola vez)
- Si la venta proviene de un pedido ya entregado: el stock ya se descontó al entregar el pedido, no se descuenta dos veces
- Al anular una venta: se devuelve `Inventario.cantidad`
