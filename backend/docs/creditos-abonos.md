# Créditos y abonos — Spec 010

API bajo `/api/v1`. Las respuestas siguen `{ ok, data, meta, error }`. Las rutas
de bodega requieren JWT de Administrador o Vendedor; cambios administrativos
requieren Administrador.

## Endpoints disponibles con el esquema actual

| Método y ruta | Resultado |
|---|---|
| `GET /creditos?page&limit&estado&sort&order&q` | Lista créditos físicos. `sort` se limita a columnas permitidas. `criterio=codigo` responde `501`, ya que no existe `Credito.codigo`. |
| `GET /creditos/:id` | Crédito y abonos asociados; `404` si no existe. |
| `PATCH /creditos/:id/estado` | Actualiza `Credito.estado_credito`. No permite finalizar si `saldo_pendiente` no es cero (`409`). |
| `GET /abonos?page&limit&cliente&q&desde&hasta` | Lista abonos físicos; `estado` no se admite porque la columna no existe. |
| `GET /abonos/:id` | Detalle físico del abono; `404` si no existe. |

Las consultas se ejecutan en repositorios con `mysql2/promise` y parámetros.
La salida solo representa valores almacenados; los campos que el esquema no
puede proporcionar aparecen como `null` o se identifican en `meta`.

## Endpoints registrados pero bloqueados por el esquema

| Método y ruta | Motivo principal |
|---|---|
| `POST /creditos` | Faltan atributos contractuales y trazabilidad requeridos; las reglas completas de cupo siguen en TBD-07. |
| `PATCH /creditos/:id/anulacion` | Falta almacenar motivo de anulación. |
| `GET /clientes/me/creditos` | `Clientes` no tiene relación con `Usuario`. |
| `GET /creditos/por-vencer?dias=5` | Faltan día de pago y fecha de inicio contractual. |
| `POST /creditos/:id/recordatorio` | Faltan datos de vencimiento y mecanismo de notificaciones (TBD-02). |
| `POST /pedidos/:id/abonos` | No hay relación de `Abonos` con `Pedidos`, estado del abono ni saldos de pedido. |
| `POST /clientes/me/pedidos/:id/abonos` | Faltan relación cliente-usuario, relación del abono con pedido y estado. |
| `PATCH /abonos/:id/verificacion` | No existe estado del abono ni datos de auditoría. |
| `GET /clientes/me/abonos` | `Clientes` no tiene relación con `Usuario`. |
| `PATCH /abonos/:id/anulacion` | Faltan estado, relación con pedido y datos de auditoría/restitución. |
| `GET /abonos/:id/pdf` | No se puede formar un comprobante completo sin código, pedido y estado persistidos. |

Estas operaciones devuelven `501 ESQUEMA_CREDITOS_ABONOS_PENDIENTE` con los
campos/relaciones faltantes. No alteran datos ni simulan transacciones.
Las lecturas de cartera para Vendedor también responden `501`, ya que no existe
`Clientes.id_vendedor_asignado` para limitar los resultados.

## Esquema físico usado y brechas

Lecturas: `Credito`, `Clientes`, `Tipo_Cliente`, `Abonos` y `Metodos_de_pago`,
relacionados mediante las FK existentes (`Credito.Clientes_id`,
`Clientes.Tipo_Cliente_id`, `Abonos.Credito_id` y
`Abonos.Metodos_de_pago_id`).

Las propuestas de pedidos y cartera están versionadas en
[`004_pedidos.sql`](../database/migraciones/004_pedidos.sql) y
[`005_creditos_abonos.sql`](../database/migraciones/005_creditos_abonos.sql);
dependen también de la migración 003 de producto/inventario y requieren
aprobación antes de aplicarse. En particular, el esquema no contiene `Credito.codigo`,
`Credito.dia_pago`, `Credito.fecha_inicio`, `Credito.condiciones` ni
`Credito.motivo_anulacion`; tampoco `Abonos.id_pedido`, `Abonos.id_cliente`,
`Abonos.estado`, `Abonos.soporte_url`, ni campos de saldo/abonos en `Pedidos`.
No se modificaron `schema.sql` ni `seed.sql`; `CAMBIOS.md` contiene propuestas
documentales pendientes, no aplicadas.

## Errores y pruebas

- `401`: falta JWT válido.
- `403`: rol insuficiente.
- `404`: crédito o abono inexistente.
- `409`: intento de finalizar crédito con saldo pendiente.
- `422`: entrada inválida.
- `501`: operación depende de esquema o decisión pendiente.

Desde `backend/`: `node --test tests\\creditos-abonos.*.test.js tests\\credito.model.test.js tests\\abono.model.test.js`.
La integración MySQL está preparada, pero fue omitida y no se ha verificado
conexión real por falta de credenciales confirmadas.
