# Plan técnico — Spec 010: Créditos y abonos

**Rama prevista**: `010-creditos-abonos`
**SRS disponible**: v1.0, HU-80–HU-94
**Estado**: implementación parcial limitada al esquema físico vigente

## Alcance implementado

Se implementaron consultas y reglas que pueden sostenerse con las tablas físicas:

- Lectura paginada y filtrada de `Credito`, con datos de `Clientes` y `Tipo_Cliente`.
- Detalle de crédito con sus filas de `Abonos` y `Metodos_de_pago`.
- Cambio de `Credito.estado_credito`, incluida la regla de no finalizar con saldo pendiente.
- Lectura paginada y filtrada de abonos usando las relaciones físicas disponibles.
- Validaciones, autenticación, permisos, respuestas centralizadas y pruebas con repositorios simulados.

## Rutas y estado

Todas las rutas se montan bajo `/api/v1`. Los detalles y ejemplos están en
[`backend/docs/creditos-abonos.md`](../backend/docs/creditos-abonos.md).

Implementables con el esquema actual:

- `GET /creditos`
- `GET /creditos/:id`
- `PATCH /creditos/:id/estado`
- `GET /abonos`
- `GET /abonos/:id`

Las rutas de escritura de créditos/abonos, vistas propias, vencimientos,
recordatorios y comprobantes están registradas y validadas, pero responden
`501 ESQUEMA_CREDITOS_ABONOS_PENDIENTE` cuando requieren datos que el esquema
no almacena. No se simulan cambios de saldo ni estados de abonos.

## Tablas y relaciones consultadas

- `Credito.Clientes_id` → `Clientes.id`.
- `Clientes.Tipo_Cliente_id` → `Tipo_Cliente.id`.
- `Abonos.Credito_id` → `Credito.id`.
- `Abonos.Metodos_de_pago_id` → `Metodos_de_pago.id`.

Los repositorios usan `mysql2/promise`, consultas parametrizadas y ordenación
mediante una lista permitida de columnas. No se modificó SQL.

## Cambios de esquema pendientes de aprobación

Consultar `backend/database/CAMBIOS.md` y la migración propuesta
`backend/database/migraciones/005_creditos_abonos.sql`, dependiente de la
migración 004 de pedidos. Ambas están pendientes de aprobación/aplicación. Las
operaciones especificadas requieren atributos ausentes en `Credito` (código,
día de pago, fecha de inicio, condiciones, motivo de anulación y usuario
otorgante), en `Abonos` (código, pedido, cliente, soporte, estado y auditoría),
y en `Pedidos` (saldos y totales).
Las vistas propias y el alcance de Vendedor requieren relacionar clientes con
usuarios y asignar vendedor. No asumir que las propuestas SQL están aprobadas.

## TBD

- `TBD-02`: servicio/mecanismo de notificaciones para recordatorios.
- `TBD-07`: políticas de cupo, documentación e intereses de mora.

La integración MySQL está preparada, pero no se ejecutó contra una base real:
faltan credenciales confirmadas. La prueba de integración queda omitida hasta
configurar una base de pruebas.
