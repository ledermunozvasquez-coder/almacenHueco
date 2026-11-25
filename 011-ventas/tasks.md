# Tareas — Spec 011: Ventas

**Rama**: `011-ventas`  
**Instrucción**: Marcar `[X]` solo cuando la tarea esté implementada y comprobada.

## HU-95 — Crear una venta · P1

- [X] T95-1: Crear repositorio de ventas (`ventas.repository.js`)
- [X] T95-2: Crear servicio de ventas (`ventas.service.js`) con RN-22, RN-23
- [X] T95-3: Crear controlador de ventas (`ventas.controller.js`)
- [X] T95-4: Crear validador de ventas (`ventas.validator.js`)
- [X] T95-5: Crear rutas de ventas (`ventas.routes.js`) con POST /api/v1/ventas
- [X] T95-6: Implementar PATCH /api/v1/ventas/:id/confirmacion (confirmar venta, descontar stock)
- [X] T95-7: Implementar GET /api/v1/ventas/:id/comprobante.pdf (devuelve 501 pendiente)
- [ ] T95-8: Probar crear venta con cliente y productos
- [ ] T95-9: Probar error: venta sin cliente o sin productos (422)
- [ ] T95-10: Probar precio mayorista (20%) y detal (25%)

## HU-96 — Agregar productos a una venta · P1

- [X] T96-1: Implementar POST /api/v1/ventas/:id/productos
- [ ] T96-2: Probar agregar producto a venta en proceso (recalcular subtotal, IVA, total)
- [ ] T96-3: Probar error: producto sin existencia disponible (409)

## HU-97 — Quitar productos de una venta · P2

- [X] T97-1: Implementar DELETE /api/v1/ventas/:id/productos/:idProducto
- [ ] T97-2: Probar quitar producto de venta no confirmada (recalcular)
- [ ] T97-3: Probar error: quitar producto de venta confirmada (409)

## HU-98 — Listar ventas · P1

- [X] T98-1: Implementar GET /api/v1/ventas con paginación y filtros
- [ ] T98-2: Probar listado con código, fecha, cliente, total, método de pago, estado

## HU-99 — Buscar ventas · P2

- [X] T99-1: Implementar búsqueda por id, cliente, fecha con filtros combinados
- [ ] T99-2: Probar búsqueda en tiempo real

## HU-100 — Generar el PDF de las ventas · P2

- [X] T100-1: Implementar GET /api/v1/reportes/ventas con formato=pdf (devuelve 501)
- [ ] T100-2: Probar generación de PDF de ventas filtradas

## HU-101 — Anular una venta · P1

- [X] T101-1: Implementar PATCH /api/v1/ventas/:id/anulacion
- [ ] T101-2: Probar anular venta confirmada (devolver existencias)
- [ ] T101-3: Probar error: usuario sin permiso ventas_anular (403)

## HU-102 — Ver detalle y exportar a Excel · P3

- [X] T102-1: Implementar GET /api/v1/ventas/:id (detalle)
- [X] T102-2: Implementar GET /api/v1/reportes/ventas?formato=xlsx&campos (devuelve 501)
- [ ] T102-3: Probar exportación a Excel con campos seleccionados

## HU-103 — Facturar un pedido · P1

- [X] T103-1: Implementar POST /api/v1/pedidos/:id/venta
- [ ] T103-2: Probar facturar pedido pagado o a crédito
- [ ] T103-3: Probar error: facturar pedido con saldo pendiente sin crédito (409)
