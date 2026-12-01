# Tareas — Spec 011: Ventas

Marcar `[X]` solo cuando el trabajo esté implementado y comprobado. Las rutas
con respuesta `501` son contratos bloqueados, no funcionalidades terminadas.

## Consultas y reportes físicos

- [X] Crear modelo de venta y detalle con las columnas disponibles.
- [X] Implementar repositorio parametrizado para listados, detalle y filtros.
- [X] Implementar listado/búsqueda con paginación, fecha, cliente y estado.
- [X] Implementar detalle con líneas de venta.
- [X] Implementar reporte PDF y Excel con campos físicos permitidos y límite 10 MiB.
- [X] Aplicar JWT, roles de lectura, permiso de reportes y validaciones.
- [X] Probar modelos, parámetros de repositorio, servicios, rutas y errores.
- [X] Preparar integración opcional contra MySQL.
- [X] Documentar endpoints y colección Postman.

## Escrituras y comprobantes bloqueados

- [ ] Crear venta con precios por margen, IVA y líneas: faltan `Ventas.subtotal`,
  `Ventas.iva`, `Detalle_Venta.costo_unitario`; TBD-03/TBD-04 sin resolver.
- [ ] Confirmar venta y descontar inventario desde el endpoint: la lógica común
  existe en inventario, pero requiere migración 003/backfill y coordinación
  transaccional con la cabecera/detalles de venta.
- [ ] Agregar/quitar productos antes de confirmar: falta estado de borrador de
  venta y no existe reserva verificable.
- [ ] Anular venta y devolver existencias con trazabilidad: falta motivo/auditoría
  y no se puede validar la operación de inventario.
- [ ] Emitir comprobante completo/legal: TBD-03/TBD-04 y atributos fiscales no
  definidos.
- [ ] Facturar pedido: faltan `Ventas.id_pedido`, `Pedidos.saldo`,
  `Pedidos.metodo_pago` y soporte de inventario para evitar doble descuento.

## Verificación pendiente

- [X] Preparar migraciones versionadas propuestas para producto/inventario y ventas, sin aplicarlas.
- [ ] Ejecutar prueba de integración con MySQL cuando exista base de pruebas
  y credenciales confirmadas.
- [ ] Obtener decisión sobre régimen tributario, tarifa de IVA y alcance del
  comprobante (TBD-03/TBD-04).
