# Tareas — Spec 009: Pedidos

**Rama**: `009-pedidos`  
**Instrucción**: Marcar `[X]` solo cuando la tarea esté implementada y comprobada.

## HU-67 — Crear un pedido (bodega) · P1

- [X] T67-1: Crear repositorio de pedidos (`pedidos.repository.js`) con consultas SQL parametrizadas
- [X] T67-2: Crear servicio de pedidos (`pedidos.service.js`) con lógica de negocio RN-14, RN-17
- [X] T67-3: Crear controlador de pedidos (`pedidos.controller.js`) con formato `{ok,data,meta,error}`
- [X] T67-4: Crear validador de pedidos (`pedidos.validator.js`) con express-validator
- [X] T67-5: Crear rutas de pedidos (`pedidos.routes.js`) con POST /api/v1/pedidos
- [ ] T67-6: Probar creación de pedido con cliente activo, método de pago y productos
- [ ] T67-7: Probar error: pedido sin productos o total 0 (422)
- [ ] T67-8: Probar error: pedido a crédito que supera cupo disponible (409)
- [ ] T67-9: Verificar transacción: pedido + detalle + stock_reservado atómicos

## HU-68 — Hacer un pedido como cliente · P1

- [X] T68-1: Implementar POST /api/v1/clientes/me/pedidos con cliente autocompletado
- [ ] T68-2: Probar creación de pedido como cliente autenticado
- [ ] T68-3: Probar error: cantidad mayor a disponible (409)

## HU-69 — Agregar productos al pedido · P1

- [X] T69-1: Implementar POST /api/v1/pedidos/:id/productos
- [ ] T69-2: Probar agregar producto a pedido pendiente (total se recalcula)
- [ ] T69-3: Probar producto repetido actualiza cantidad (no duplica)
- [ ] T69-4: Probar error: cantidad 0 o pedido anulado/entregado/enviado (409)

## HU-70 — Quitar un producto del pedido · P2

- [X] T70-1: Implementar DELETE /api/v1/pedidos/:id/productos/:idProducto
- [ ] T70-2: Probar quitar producto de pedido pendiente/preparación (libera stock, recalcula total)
- [ ] T70-3: Probar error: pedido confirmado con pago, entregado, enviado o anulado (409)

## HU-71 — Cambiar el estado del pedido · P1

- [X] T71-1: Implementar PATCH /api/v1/pedidos/:id/estado
- [ ] T71-2: Probar confirmar pedido: registra fecha_confirmacion y vencimiento 24h
- [ ] T71-3: Probar pasar de confirmado a preparando y luego a entregado
- [ ] T71-4: Probar error: pedido con saldo pendiente sin crédito no se entrega/envía (409)
- [ ] T71-5: Verificar descuento de stock separado al entregar/enviar

## HU-72 — Listar pedidos · P1

- [X] T72-1: Implementar GET /api/v1/pedidos con paginación y filtros
- [X] T72-2: Implementar GET /api/v1/clientes/me/pedidos (solo pedidos del cliente autenticado)
- [ ] T72-3: Probar listado paginado con número, cliente, fecha, tipo de pago, total, saldo, estado, vencimiento
- [ ] T72-4: Probar cliente solo ve sus pedidos

## HU-73 — Buscar pedidos · P2

- [X] T73-1: Implementar búsqueda por código, fecha, cliente, total en GET /api/v1/pedidos
- [ ] T73-2: Probar búsqueda sin distinguir mayúsculas

## HU-74 — Ver el detalle de un pedido · P2

- [X] T74-1: Implementar GET /api/v1/pedidos/:id
- [ ] T74-2: Probar detalle con cliente, pago, fechas, productos, total, abonos, saldo, estado, envío

## HU-75 — Anular un pedido · P1

- [X] T75-1: Implementar PATCH /api/v1/pedidos/:id/anulacion
- [ ] T75-2: Probar anular pedido no entregado: estado anulado, stock vuelve a disponible
- [ ] T75-3: Probar error: pedido entregado o enviado no se anula (409)
- [ ] T75-4: Verificar transacción: anulación + devolución de stock_reservado atómicas

## HU-76 — Generar el PDF de un pedido · P2

- [X] T76-1: Implementar GET /api/v1/pedidos/:id/pdf (devuelve 501 pendiente de implementar)
- [ ] T76-2: Probar generación de PDF (máximo 10 MB, menos de 5 segundos)

## HU-77 — Anular automáticamente pedidos no pagados en 24h · P1

- [X] T77-1: Implementar tarea programada cada 5 minutos (endpoint ejecutar-anulacion)
- [ ] T77-2: Probar anulación automática de pedido confirmado sin crédito vencido
- [ ] T77-3: Probar liberación de stock_reservado al anular (decrementar, no incrementar)
- [ ] T77-4: Probar exclusión: pedidos pagados (saldo=0) no se anulan
- [ ] T77-5: Probar exclusión: pedidos a crédito no se anulan
- [X] T77-6: Implementar GET /api/v1/pedidos/por-vencer?horas=2
- [ ] T77-7: Probar alerta de pedidos que vencen en 2 horas

## HU-78 — Registrar el envío por transportadora · P2

- [X] T78-1: Implementar PATCH /api/v1/pedidos/:id/envio
- [ ] T78-2: Probar registrar envío con transportadora, guía y flete
- [ ] T78-3: Probar error: pedido con saldo pendiente sin crédito no se envía (409)

## HU-79 — Generar el informe de pedidos · P3

- [X] T79-1: Implementar GET /api/v1/reportes/pedidos?desde&hasta&formato (devuelve 501 pendiente de implementar)
- [ ] T79-2: Probar informe con totales por estado, anulados por vencimiento, tiempo promedio entrega
