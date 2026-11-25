# Plan Técnico — Spec 010: Créditos y abonos

**Rama**: `010-creditos-abonos`  
**SRS**: §4.10 Créditos y abonos (HU-80 – HU-94)  
**Constitución**: Principios I–VII aplicables  
**Estado**: Plan para revisión

## 1. Alcance

Implementar la gestión de créditos para clientes mayoristas (cupo, día de pago, saldo) y los abonos de clientes a sus pedidos. Incluye creación, listado, búsqueda, detalle, cambio de estado, anulación de créditos, registro de abonos (bodega y cliente), verificación de abonos, anulación de abonos, PDF de comprobantes y control de vencimientos de cartera.

## 2. Endpoints (16 únicos)

| # | Método | Ruta | HU | Prioridad |
|---|--------|------|----|-----------|
| 1 | POST | `/api/v1/creditos` | HU-80 | P1 |
| 2 | GET | `/api/v1/creditos?page&limit&estado&sort&criterio&q` | HU-81, HU-82 | P1, P2 |
| 3 | GET | `/api/v1/creditos/:id` | HU-83 | P2 |
| 4 | PATCH | `/api/v1/creditos/:id/estado` | HU-84 | P2 |
| 5 | PATCH | `/api/v1/creditos/:id/anulacion` | HU-85 | P2 |
| 6 | GET | `/api/v1/clientes/me/creditos?q&formato` | HU-86 | P2 |
| 7 | POST | `/api/v1/pedidos/:id/abonos` | HU-87 | P1 |
| 8 | POST | `/api/v1/clientes/me/pedidos/:id/abonos` | HU-88 | P2 |
| 9 | PATCH | `/api/v1/abonos/:id/verificacion` | HU-88 | P2 |
| 10 | GET | `/api/v1/abonos?page&limit&cliente&estado&q` | HU-89, HU-90 | P1, P2 |
| 11 | GET | `/api/v1/clientes/me/abonos` | HU-89 | P1 |
| 12 | GET | `/api/v1/abonos/:id` | HU-91 | P2 |
| 13 | PATCH | `/api/v1/abonos/:id/anulacion` | HU-92 | P2 |
| 14 | GET | `/api/v1/abonos/:id/pdf` | HU-93 | P2 |
| 15 | GET | `/api/v1/creditos/por-vencer?dias=5` | HU-94 | P2 |
| 16 | POST | `/api/v1/creditos/:id/recordatorio` | HU-94 | P2 |

## 3. Dependencias de módulos compañeros (no implementar)

| Módulo | Contrato necesario | Estado |
|--------|-------------------|--------|
| 008-clientes | `GET /api/v1/clientes` (tipo, vendedor asignado, estado), `GET /api/v1/clientes/:id` | Pendiente |
| 009-pedidos | `GET /api/v1/pedidos/:id` (saldo del pedido, estado), ya implementado | Disponible |
| 003-gestion-acceso | `authenticateToken`, `requirePermission`, `req.usuario` | Pendiente |

## 4. Cambios de base de datos (`backend/database/CAMBIOS.md`)

Columnas nuevas en `Credito`: `codigo`, `dia_pago`, `fecha_inicio`, `condiciones`, `tasa_interes_mora` (pendiente TBD-07), `motivo_anulacion`, `id_otorgado_por`.  
Columnas nuevas en `Abonos`: `codigo`, `id_pedido`, `id_cliente`, `soporte_url`, `estado`, `registrado_por`, `nota_credito`.  
Columnas reutilizadas: `id`, `cupo_maximo`, `cuotas`, `saldo_pendiente`, `fecha_creacion`, `fecha_actualizacion`, `estado_credito`, `Clientes_id`, `monto`, `fecha`, `observaciones`, `Credito_id`, `Metodos_de_pago_id`.

## 5. Reglas de negocio (RN-)

- **RN-18**: Solo Administrador otorga créditos, solo a mayoristas activos; un cliente tiene un solo crédito habilitado.
- **RN-19**: Saldo del crédito = suma de saldos de pedidos a crédito; si no está en cero en día de pago, pasa a vencido.
- **RN-20**: Todo abono se asocia a un pedido y no supera su saldo; abonos de bodega quedan pagados; de cliente quedan pendientes hasta verificación.
- **RN-21**: Anular un abono restituye saldo del pedido y del crédito en misma transacción.

## 6. TBD pendientes (no inventar valores)

| ID | Qué falta | Impacto |
|----|-----------|---------|
| TBD-02 | Mecanismo de notificaciones al correo | Recordatorios y notificaciones no implementados como envío real |
| TBD-07 | Cupo máximo, documentos, intereses de mora | `tasa_interes_mora` queda sin lógica de cálculo |

## 7. Transacciones

Operaciones que modifican varias tablas se ejecutan en transacción:
- Crear abono (bodega): Abonos + Pedidos.total_abonado/saldo + Credito.saldo_pendiente
- Verificar abono: Abonos.estado + Pedidos.total_abonado/saldo + Credito.saldo_pendiente
- Anular abono: Abonos.estado + Pedidos.total_abonado/saldo + Credito.saldo_pendiente

## 8. Reglas de abonos por estado

- Abono registrado por bodega: estado `pagado`, afecta saldos inmediatamente.
- Abono registrado por cliente: estado `pendiente`, no afecta saldos hasta verificación.
- Abono verificado: pasa a `pagado`, actualiza saldos.
- Abono rechazado/anulado mientras está pendiente: no modifica saldos.
- Abono pagado anulado: revierte saldos.

Regla: `Pedidos.saldo = Pedidos.total - Pedidos.total_abonado`
