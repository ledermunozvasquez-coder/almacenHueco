# Tareas — Spec 010: Créditos y abonos

**Rama**: `010-creditos-abonos`  
**Instrucción**: Marcar `[X]` solo cuando la tarea esté implementada y comprobada.

## HU-80 — Crear un crédito · P1

- [X] T80-1: Crear repositorio de créditos (`creditos.repository.js`)
- [X] T80-2: Crear servicio de créditos (`creditos.service.js`) con RN-18, RN-19
- [X] T80-3: Crear controlador de créditos (`creditos.controller.js`)
- [X] T80-4: Crear validador de créditos (`creditos.validator.js`)
- [X] T80-5: Crear rutas de créditos (`creditos.routes.js`) con POST /api/v1/creditos
- [ ] T80-6: Probar creación de crédito (solo Admin, mayorista activo)
- [ ] T80-7: Probar error: Vendedor intentando crear crédito (403)
- [ ] T80-8: Probar error: cupo excede política (409/422)

## HU-81 — Listar los créditos · P1

- [X] T81-1: Implementar GET /api/v1/creditos con paginación, filtros, ordenamiento
- [ ] T81-2: Probar listado con cliente, cupo, saldo, estado
- [ ] T81-3: Probar Vendedor solo ve créditos de sus clientes asignados (RF-CRE-04)

## HU-82 — Buscar créditos · P2

- [X] T82-1: Implementar búsqueda por criterio en GET /api/v1/creditos
- [ ] T82-2: Probar búsqueda sin distinguir mayúsculas

## HU-83 — Ver el detalle de un crédito · P2

- [X] T83-1: Implementar GET /api/v1/creditos/:id
- [ ] T83-2: Probar detalle con cupo disponible, pedidos a crédito, abonos

## HU-84 — Cambiar el estado de un crédito · P2

- [X] T84-1: Implementar PATCH /api/v1/creditos/:id/estado
- [ ] T84-2: Probar finalizar crédito con saldo en cero
- [ ] T84-3: Probar error: finalizar crédito con saldo (409)
- [ ] T84-4: Probar error: Vendedor intentando cambiar estado (403)

## HU-85 — Anular un crédito · P2

- [X] T85-1: Implementar PATCH /api/v1/creditos/:id/anulacion
- [ ] T85-2: Probar anular crédito con motivo
- [ ] T85-3: Probar error: Vendedor intentando anular (403)

## HU-86 — Consultar mis créditos · P2

- [X] T86-1: Implementar GET /api/v1/clientes/me/creditos
- [ ] T86-2: Probar cliente ve solo sus créditos, ordenados reciente a antiguo

## HU-87 — Registrar un abono (bodega) · P1

- [X] T87-1: Crear repositorio de abonos (`abonos.repository.js`)
- [X] T87-2: Crear servicio de abonos (`abonos.service.js`) con RN-20, RN-21
- [X] T87-3: Crear controlador de abonos (`abonos.controller.js`)
- [X] T87-4: Crear validador de abonos (`abonos.validator.js`)
- [X] T87-5: Crear rutas de abonos (`abonos.routes.js`) con POST /api/v1/pedidos/:id/abonos
- [ ] T87-6: Probar registro de abono por bodega (estado pagado, afecta saldos)
- [ ] T87-7: Probar error: abono mayor que saldo (422)
- [ ] T87-8: Verificar transacción: abono + saldo pedido + saldo crédito atómicos

## HU-88 — Registrar un abono como cliente · P2

- [X] T88-1: Implementar POST /api/v1/clientes/me/pedidos/:id/abonos (estado pendiente)
- [X] T88-2: Implementar PATCH /api/v1/abonos/:id/verificacion (verificar/rechazar)
- [ ] T88-3: Probar abono de cliente queda pendiente
- [ ] T88-4: Probar verificación de abono por bodega (pasa a pagado, actualiza saldos)
- [ ] T88-5: Probar rechazo de abono con motivo

## HU-89 — Listar abonos · P1

- [X] T89-1: Implementar GET /api/v1/abonos con paginación y filtros
- [X] T89-2: Implementar GET /api/v1/clientes/me/abonos
- [ ] T89-3: Probar cliente solo ve sus abonos, vendedor solo de sus clientes

## HU-90 — Buscar abonos · P2

- [X] T90-1: Implementar búsqueda en GET /api/v1/abonos
- [ ] T90-2: Probar búsqueda por fecha, cliente, valor

## HU-91 — Ver el detalle de un abono · P2

- [X] T91-1: Implementar GET /api/v1/abonos/:id
- [ ] T91-2: Probar detalle con pedido, cliente, método, valor, soporte, estado

## HU-92 — Anular un abono · P2

- [X] T92-1: Implementar PATCH /api/v1/abonos/:id/anulacion
- [ ] T92-2: Probar anular abono pagado (restitución de saldos)
- [ ] T92-3: Probar error: abono ya anulado (409)
- [ ] T92-4: Verificar transacción: anulación + restitución de saldos atómicas

## HU-93 — Generar el PDF de un abono · P2

- [X] T93-1: Implementar GET /api/v1/abonos/:id/pdf (devuelve 501 pendiente)
- [ ] T93-2: Probar generación de comprobante PDF

## HU-94 — Controlar los vencimientos de cartera · P2

- [X] T94-1: Implementar GET /api/v1/creditos/por-vencer?dias=5
- [X] T94-2: Implementar POST /api/v1/creditos/:id/recordatorio
- [ ] T94-3: Probar listar créditos por vencer y vencidos
- [ ] T94-4: Probar envío de recordatorio (pendiente TBD-02)
