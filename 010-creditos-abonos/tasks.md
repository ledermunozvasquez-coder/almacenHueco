# Tareas — Spec 010: Créditos y abonos

Marcar `[X]` únicamente cuando haya implementación comprobable. Las tareas que
requieren cambios SQL no aprobados permanecen pendientes; tener una ruta
registrada que responde `501` no significa que la funcionalidad esté terminada.

## Lecturas y estado físico de créditos

- [X] Crear modelo de crédito sin consultas SQL.
- [X] Consultar lista paginada, filtros y orden permitido.
- [X] Consultar crédito con abonos físicos asociados.
- [X] Cambiar `estado_credito` y rechazar la finalización con saldo pendiente.
- [X] Validar autenticación, permisos, errores 404/409/422 y límite de esquema.
- [ ] Buscar por código: requiere `Credito.codigo`.
- [ ] Restringir cartera de Vendedor a clientes asignados: requiere asignación en `Clientes`.

## Operaciones de crédito

- [ ] Crear crédito solo para mayorista activo y aplicar reglas de cupo: faltan atributos requeridos y política TBD-07.
- [ ] Anular crédito con motivo: falta `Credito.motivo_anulacion`.
- [ ] Consultar créditos propios: falta relación verificable entre `Clientes` y `Usuario`.
- [ ] Listar créditos por vencer: faltan día de pago y fecha contractual.
- [ ] Enviar recordatorios: faltan datos de vencimiento y mecanismo TBD-02.

## Lecturas y operaciones de abonos

- [X] Crear modelo de abono con los datos físicos disponibles.
- [X] Consultar lista paginada y búsqueda por cliente, texto y fechas.
- [X] Consultar detalle físico del abono.
- [X] Validar autenticación, permisos, errores 404/422 y filtros no soportados.
- [ ] Filtrar por estado y verificar/rechazar abonos: falta `Abonos.estado`.
- [ ] Registrar abono de bodega o cliente: faltan relación con pedido, cliente y estado.
- [ ] Aplicar/revertir saldos de pedido y crédito atómicamente: faltan saldos de pedido y relación del abono con pedido.
- [ ] Consultar abonos propios: falta relación entre `Clientes` y `Usuario`.
- [ ] Limitar cartera del Vendedor: falta asignación de vendedor en `Clientes`.
- [ ] Anular abonos con trazabilidad: faltan estado, motivo/auditoría y relación con pedido.
- [ ] Generar comprobante PDF completo: faltan código, pedido y estado persistidos.

## Verificación y entrega

- [X] Preparar migraciones versionadas propuestas para pedidos y créditos/abonos, sin aplicarlas.
- [X] Pruebas unitarias de modelos, repositorio, servicio y rutas con dependencias simuladas.
- [X] Pruebas de validación, autenticación, permisos, 404, 409, 422 y respuestas 501 por brechas de esquema.
- [X] Documentar endpoints y limitaciones en `backend/docs/creditos-abonos.md`.
- [X] Preparar colección Postman sin credenciales en `backend/docs/postman/creditos-abonos.postman_collection.json`.
- [ ] Ejecutar integración real cuando exista una base de pruebas y credenciales confirmadas.
