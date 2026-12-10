# Tareas — Spec 009: Pedidos

**Estado:** logica y rutas implementadas en codigo; despliegue e integracion
MySQL pendientes. Las migraciones no se han aplicado durante este cierre.

## HU-67 — Crear pedido (bodega)

- [x] Validar cliente, productos, cantidades y cupo de credito.
- [x] Crear cabecera/detalles y reservar existencias en una transaccion.
- [x] Registrar salidas y controlar pedidos con productos repetidos.
- [ ] Aplicar migraciones requeridas y conciliar reservas historicas antes del
  despliegue.

## HU-68 — Pedido propio del cliente

- [x] Crear y listar pedidos asociados a la cuenta autenticada.
- [ ] Aplicar migracion 010 para el enlace `Clientes.Usuario_id`.
- [ ] Implementar notificacion por correo cuando se apruebe/configure TBD-02.

## HU-69/HU-70 — Agregar o quitar productos

- [x] Ajustar detalles, reserva y credito de forma transaccional.
- [ ] Aplicar migracion 011 y conciliar stock reservado previo al despliegue.

## HU-71 — Cambiar estado

- [x] Validar transiciones, vencimiento y actualizacion de inventario cuando
  corresponda.
- [ ] Implementar y operar la anulacion automatica programada de pedidos
  vencidos; el endpoint de consulta de alertas no sustituye el scheduler.
- [ ] Configurar notificaciones reales (TBD-02).

## HU-72/HU-73 — Listar, buscar y consultar pedidos propios

- [x] Listado paginado con filtros y limite por rol.
- [x] Listado propio del cliente autenticado.
- [ ] Probar los casos contra MySQL con migraciones aplicadas.

## HU-74/HU-76 — Detalle y PDF

- [x] Consultar cabecera, detalles, total, abonos y saldo derivado.
- [x] Generar PDF de pedido en codigo.
- [ ] Verificar datos y salida PDF contra MySQL migrado.

## HU-75 — Anular

- [x] Exigir motivo/confirmacion y restaurar reservas en transaccion.
- [ ] Verificar operacion real despues de aplicar migraciones.

## HU-77 — Vencimientos

- [x] Exponer consulta de pedidos proximos a vencer.
- [ ] Implementar tarea automatica de anulacion y validar reglas pendientes.

## HU-78 — Envio

- [x] Registrar transportadora, guia y flete en pedido.
- [X] Acordar quién asume el costo de flete: el cliente (ver Clarifications FR-026).
- [ ] Aplicar la migración 011 en MySQL.

## HU-79 — Informe

- [x] Generar reporte PDF/Excel en codigo con filtros disponibles.
- [ ] Verificar reportes contra MySQL y datos migrados.

## Verificacion y entrega

- [x] Pruebas unitarias con dependencias simuladas.
- [x] Instrucciones manuales de migracion y rollback documentadas.
- [x] Ejecutar integracion MySQL en base aislada `_test`. (verificado 2026-12-10 en base de pruebas; ver `backend/docs/evidencias/`)
- [x] Guardar evidencia de la integracion antes del cierre final. (verificado 2026-12-10 en base de pruebas; ver `backend/docs/evidencias/`)

## Frontend (UI)

- [X] Vista `FRONTEND/src/pages/pedidos/pedidos.html` con HTML fijo, estilos propios y lógica en módulo ES.
- [X] Servicio en `FRONTEND/src/services/` (único punto de `fetch`) para los endpoints de la spec.
- [X] Estados cargando / vacío / error / datos y paginación.
- [X] Errores 401/403/422/409 mostrados al usuario; 422 asociado a cada campo.
- [X] Restricción por rol en la ruta y en los botones (`data-roles`).
- [X] Modo cliente (`/clientes/me/pedidos`) y modo bodega en la misma vista.
- [X] Enlaces a cotización de flete (spec 013) y abonos (spec 010).
- [X] Prueba de humo en Chrome headless sin errores de JavaScript (`FRONTEND/docs/herramientas/prueba-humo-ui.js`), en escritorio y móvil.
- [ ] Capturas de los casos de éxito con MySQL y datos reales (`FRONTEND/docs/pruebas-ui.md`, filas «pendiente BD»).
