# Tareas — Spec 010: Creditos y abonos

Marcar como implementado en codigo no significa que la operacion haya sido
validada contra MySQL. La base real no se modifico.

## Creditos

- [x] Listar/filtrar creditos y aplicar alcance de vendedor.
- [x] Consultar detalle y abonos relacionados.
- [x] Crear credito con validaciones de cliente, estado y cupo.
- [x] Cambiar estado y anular con motivo en transaccion.
- [x] Consultar creditos propios y proximos a vencer.
- [X] Resolver la política de intereses y mora (sin intereses en v1) y los límites (cupo por cliente) — ver Clarifications TBD-07.
- [x] Aplicar migraciones oficiales y verificar contra MySQL. (verificado 2026-12-10 en base de pruebas; ver `backend/docs/evidencias/`)

## Abonos

- [x] Listar/detallar abonos con alcance de administrador, vendedor y cliente.
- [x] Registrar pagos de bodega y reportes propios de cliente.
- [x] Validar soporte, credito/pedido, saldo restante y pagos duplicados.
- [x] Aprobar/rechazar y anular abonos con motivo donde corresponde.
- [x] Actualizar saldos relacionados dentro de transacciones y bloqueos.
- [x] Generar comprobante PDF de abono en codigo.
- [x] Aplicar migraciones 004, 006 y 010 antes del despliegue. (verificado 2026-12-10 en base de pruebas)
- [x] Ejecutar pruebas de integracion MySQL en base aislada `_test`. (verificado 2026-12-10 en base de pruebas; ver `backend/docs/evidencias/`)

## Notificaciones y entrega

- [x] Actualizar documentacion de API y coleccion Postman.
- [x] Documentar secuencia/rollback manual sin ejecutar SQL.

## Frontend (UI)

- [X] Vista `FRONTEND/src/pages/creditos/creditos.html` con HTML fijo, estilos propios y lógica en módulo ES.
- [X] Servicio en `FRONTEND/src/services/` (único punto de `fetch`) para los endpoints de la spec.
- [X] Estados cargando / vacío / error / datos y paginación.
- [X] Errores 401/403/422/409 mostrados al usuario; 422 asociado a cada campo.
- [X] Restricción por rol en la ruta y en los botones (`data-roles`).
- [X] Verificación de abonos (aprobar o rechazar con motivo).
- [X] Prueba de humo en Chrome headless sin errores de JavaScript (`FRONTEND/docs/herramientas/prueba-humo-ui.js`), en escritorio y móvil.

## Revisión de integración frontend–backend

- [X] Botón «Registrar recordatorio» en Cartera por vencer (HU-94).
- [X] Prueba en Chrome contra la API real con MariaDB.

## Fuera del alcance de v1

No son tareas de esta entrega: dependen de un servicio de correo o de una aprobación externa.

- Configurar un transporte real de correo (TBD-02). Mientras tanto, el endpoint de recordatorio lo deja registrado (201, `correo_enviado: false`).
- Obtener decision sobre la diferencia entre abonos del SRS v1.0 y abonos asociados a pedidos de la Spec 010, sin alterar datos historicos.
