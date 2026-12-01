# Tareas — Spec 009: Pedidos

**Rama**: `009-pedidos`
**Fuente de requisitos**: SRS v1.0 disponible y Spec 009.
**Estado**: Lecturas implementadas; escrituras y reportes completos bloqueados por el esquema físico.

- [x] Preparar migraciones versionadas de producto/inventario y pedido (`003`/`004`) sin aplicarlas.
- [x] Implementar reserva, liberación y salida física compartidas en el servicio central de inventario, con transacción y control de backfill.
- [x] Preparar paso de conciliación de reservas posterior a la carga de datos.
- [ ] Revisar el resultado del backfill y aprobar reservas/precios/importes y duplicados de detalle antes de desplegar.

## HU-67 — Crear un pedido (bodega) · P1

- [x] Repositorio parametrizado para consultas físicas de pedidos.
- [x] Controlador, ruta y validación de creación.
- [x] Error `501 ESQUEMA_PEDIDOS_PENDIENTE` con columnas necesarias.
- [ ] Registrar pedido/detalles y reservar inventario en transacción: faltan campos de pago/total y `Producto.stock_reservado`.
- [x] Validar pedido sin productos o cantidad cero: `422`.
- [ ] Validar cupo de crédito: faltan datos de pedido y vínculo crédito/pedido.

## HU-68 — Hacer un pedido como cliente · P1

- [x] Ruta de creación propia con autenticación y validación.
- [ ] Persistir/autocompletar cliente: falta relación entre `Clientes` y `Usuario`, además de reservas persistibles.
- [ ] Enviar confirmación por correo: mecanismo no definido (TBD-02).

## HU-69/HU-70 — Agregar o quitar productos · P1/P2

- [x] Rutas y validadores de agregar/quitar.
- [ ] Persistir líneas sin duplicados: falta `UNIQUE(Pedidos_id, Producto_id)`.
- [ ] Reservar/liberar existencias de forma segura: falta `Producto.stock_reservado`.

## HU-71 — Cambiar el estado · P1

- [x] Ruta y validación de estados permitidos.
- [ ] Transiciones, vencimiento, saldo, entrega y descuento de stock: faltan fecha de confirmación, método de pago, saldo y reservas.
- [ ] Notificaciones por correo: TBD-02.

## HU-72/HU-73 — Listar y buscar · P1/P2

- [x] Listado paginado/filtros por estado, periodo, cliente y texto, incluyendo código, fecha, estado, vencimiento y suma de líneas.
- [x] El cálculo derivado informa su fuente en `meta.total_origen`.
- [x] Pruebas de SQL parametrizado y normalización de respuesta.
- [ ] Portal propio: no hay vínculo verificable entre `Usuario` y `Clientes`.

## HU-74 — Ver el detalle · P2

- [x] Detalle de cabecera y líneas físicas con producto.
- [ ] Método de pago, confirmación, totales/saldos y abonos por pedido: no existen los campos/relaciones requeridos.

## HU-75 — Anular · P1

- [x] Ruta y validación con motivo y confirmación.
- [ ] Anulación transaccional y devolución de reservas: faltan motivo/relación de abonos y stock reservado.

## HU-76 — PDF · P2

- [x] Endpoint conectado, validado y documentado.
- [ ] PDF completo: faltan totales, abonos y saldo del pedido.

## HU-77 — Vencimientos · P1

- [x] Endpoint de alerta conectado y validado.
- [ ] Alerta/anulación automática: no se puede distinguir crédito/pagado sin método de pago y saldo; falta reserva y no se inicia una tarea programada no funcional.

## HU-78 — Envío · P2

- [x] Endpoint y validación de transportadora, guía y flete.
- [ ] Persistir datos y transicionar a enviado: faltan columnas y decisión pendiente sobre responsabilidad del flete (FR-026).

## HU-79 — Informe · P3

- [x] Endpoint PDF/Excel conectado y validado.
- [ ] Informe completo: falta fecha de confirmación y motivo de anulación para métricas requeridas.

## Verificación

- [x] Pruebas dirigidas `node --test tests\pedidos.*.test.js`: 8 aprobadas, 0 fallidas, 1 integración omitida.
- [x] Regresión completa posterior a Spec 009 (`npm test`): 128 aprobadas, 0 fallidas, 9 integraciones omitidas.
- [ ] Integración real con MySQL: pendiente de una base de pruebas configurada.
- [ ] Completar funcionalidades tras la aprobación y aplicación de los cambios en `CAMBIOS.md`.
