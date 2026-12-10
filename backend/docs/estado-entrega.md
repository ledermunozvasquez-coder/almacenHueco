# Estado de entrega del backend

## Dictamen

**Listo para revision, con pendientes declarados** (2026-12-10). Verificado sobre una base MySQL desechable creada con `schema.sql`, migraciones 001-013 y `seed.sql`:

| Verificacion | Resultado | Evidencia |
|---|---|---|
| `npm test` (unitarias y rutas) | 228 aprobadas, 0 fallidas, 14 omitidas (las de MySQL), 1 pendiente declarada | — |
| `npm run test:integration` (MySQL) | 14 aprobadas, 0 fallidas, 1 pendiente declarada (HU-06) | [`evidencias/integracion-mysql.txt`](evidencias/integracion-mysql.txt) |
| `npm run test:api` (Newman) | 119 peticiones, 281 validaciones, 0 fallidas | [`postman/reportes/newman-junit.xml`](postman/reportes/newman-junit.xml) |
| Nominatim real, cotizacion asociada a pedido e historial | HTTP 200 | [`evidencias/envio-spec013.txt`](evidencias/envio-spec013.txt) |

Pendientes:

- **OpenRouteService no se ha probado en vivo**: falta `OPENROUTESERVICE_API_KEY`. Sin clave, la cotizacion usa Haversine y lo indica en la respuesta. La solicitud se ajusto al contrato del API (`start`/`end`) y se prueba con un doble.
- **HU-06 (Spec 001) no esta implementada**: no existe `PATCH /roles/:id/estado` porque `ROL` no tiene columna `estado`.
- Envio de correo (TBD-02): el recordatorio de credito responde `503`.
- Intereses de mora (TBD-07) sin definir.
- Anulacion automatica programada de pedidos vencidos.
- Capturas de la interfaz con datos reales.
- Las migraciones se probaron en base de pruebas; aplicarlas a la base de trabajo requiere respaldo previo.
- La rubrica oficial SENA no esta en el repositorio, y las Specs 009-013 citan un SRS v2.0 que no esta disponible (solo hay v1.0, que no incluye envios).

## Actualizacion 2026-12-10

- El codigo ya no responde `501` en ninguna ruta (migracion `012_completar_esquema_operaciones.sql`).
- Corregido: crear usuarios respondia `500` por consultar `ROL.estado`.
- Corregido: `seed.sql` usaba columnas inexistentes en `Pedidos`.
- Corregido: la solicitud a OpenRouteService usaba un parametro que el API no admite.
- Corregidas tres pruebas de integracion desactualizadas.
- La coleccion Postman crea su propio cliente mayorista y exige `201` al otorgar credito.
- Corregidas las nueve tablas auxiliares (`/tipo-clientes`, `/impuestos`, `/metodos-pago`, `/detalle-*`, `/devoluciones`, `/movimientos-inventario`): crear, editar o eliminar respondia `500` (migracion `013`).
- Corregido: un vendedor podia registrar abonos y facturar pedidos de clientes no asignados.
- Corregido: repetir el parametro `q` respondia `500`; duplicados y registros en uso ahora responden `409`.
- Limitacion conocida: las rutas `/detalle-*` y `/movimientos-inventario` escriben directo en la tabla, sin recalcular totales ni existencias.

## Fuentes y limites de evaluacion

- SRS disponible: [`../../v1.0/SRS-Almacen_El_hueco-v1.0.md`](../../v1.0/SRS-Almacen_El_hueco-v1.0.md).
- La rubrica SENA no esta en el repositorio; su cumplimiento permanece **no evaluable** hasta recibir la version oficial.
- La matriz historica de Specs 001-008 esta en [`auditoria-bloqueos-esquema.md`](auditoria-bloqueos-esquema.md). Sus porcentajes/contadores anteriores no se usan como resultado de este cierre; se deben interpretar como diagnostico previo, no como certificacion actual.
- El README raiz describe el flujo de spec-kit, no el arranque del backend. La guia de ejecucion actual es [`../README.md`](../README.md).

## Endpoints de Specs 009-013

Los estados de esta matriz separan logica presente en codigo y dependencia de migraciones. Las notas "MySQL pendiente" son anteriores al 2026-12-10: la verificacion vigente es la tabla del Dictamen, que no cubre cada ruta una por una.

### Spec 009 — Pedidos

| Metodo y ruta | Estado actual |
|---|---|
| `GET /pedidos` | Implementado; incluye filtros, paginacion y alcance por rol. MySQL pendiente. |
| `GET /pedidos/:id` | Implementado; detalle sujeto a alcance del usuario. MySQL pendiente. |
| `POST /pedidos` | Implementado transaccionalmente; depende de `004` y `011`, y de conciliar reservas historicas antes del despliegue. |
| `POST /clientes/me/pedidos` | Implementado; requiere el enlace cliente-cuenta de `010`. Notificacion de correo no implementada (TBD-02). |
| `GET /clientes/me/pedidos` | Implementado; requiere el enlace cliente-cuenta de `010`. |
| `POST /pedidos/:id/productos` | Implementado con validacion/transaccion; requiere reservas de `011`. |
| `DELETE /pedidos/:id/productos/:idProducto` | Implementado con liberacion transaccional; requiere reservas de `011`. |
| `PATCH /pedidos/:id/estado` | Implementado. La anulacion automatica programada de pedidos vencidos no esta implementada; existe consulta de alertas. |
| `PATCH /pedidos/:id/anulacion` | Implementado transaccionalmente con motivo; requiere las columnas de `011`. |
| `GET /pedidos/:id/pdf` | Implementado en codigo; no validado con MySQL migrado. |
| `GET /pedidos/por-vencer` | Implementado como consulta; no reemplaza el proceso programado de anulacion automatica. |
| `PATCH /pedidos/:id/envio` | Implementado para registrar transportadora, guia y flete; requiere `011`. La politica de cobro de flete sigue pendiente. |
| `GET /reportes/pedidos` | Implementado en codigo; el alcance de metricas completas depende de datos y migraciones. |

### Spec 010 — Creditos y abonos

| Metodo y ruta | Estado actual |
|---|---|
| `GET /creditos` | Implementado; alcance vendedor filtrado por asignacion. Depende de `010` para asignacion. |
| `POST /creditos` | Implementado transaccionalmente; depende de `010` y de resolver TBD-07. |
| `GET /creditos/:id` | Implementado; saldo/relaciones sujetos al esquema migrado. |
| `GET /clientes/me/creditos` | Implementado; depende de `Clientes.Usuario_id` de `010`. |
| `PATCH /creditos/:id/estado` | Implementado; valida que no se finalice con saldo pendiente. |
| `PATCH /creditos/:id/anulacion` | Implementado con motivo; depende de `010`. |
| `GET /creditos/por-vencer` | Implementado como consulta; depende de calendario contractual de `010`. |
| `POST /creditos/:id/recordatorio` | Parcial/bloqueado: responde `503 SERVICIO_CORREO_NO_CONFIGURADO`; no se simula envio. |
| `POST /pedidos/:id/abonos` | Implementado transaccionalmente; valida saldo, metodo y soporte; depende de `006` y `010`. |
| `POST /clientes/me/pedidos/:id/abonos` | Implementado como reporte de abono pendiente; depende del enlace de cliente en `010`. |
| `GET /abonos` | Implementado con filtros y alcance por rol; requiere `010` para estado. |
| `GET /clientes/me/abonos` | Implementado; depende del enlace cliente-cuenta. |
| `GET /abonos/:id` | Implementado; detalle con relaciones del esquema migrado. |
| `PATCH /abonos/:id/verificacion` | Implementado transaccionalmente; aprobacion/rechazo con control de saldo. |
| `PATCH /abonos/:id/anulacion` | Implementado transaccionalmente con motivo y ajuste de saldos. |
| `GET /abonos/:id/pdf` | Implementado en codigo; MySQL pendiente. |

### Spec 011 — Ventas

| Metodo y ruta | Estado actual |
|---|---|
| `POST /ventas` | Implementado: venta directa, detalle e inventario en transaccion con `precio_venta` (IVA incluido, Clarifications 011); rechaza clientes inactivos (409). Depende de `011`. |
| `GET /ventas` | Implementado para datos fisicos y filtros; MySQL pendiente. |
| `PATCH /ventas/:id/confirmacion` | Implementado como confirmación del estado físico activo; no crea un borrador fiscal inexistente. |
| `GET /ventas/:id/comprobante.pdf` | Genera comprobante interno PDF, claramente marcado como no fiscal. |
| `POST /ventas/:id/productos` | Implementado transaccionalmente con descuento de inventario y recálculo del total. |
| `DELETE /ventas/:id/productos/:idProducto` | Implementado transaccionalmente con devolución de inventario y recálculo del total. |
| `PATCH /ventas/:id/anulacion` | Implementado transaccionalmente con restauracion de existencias; requiere `011` y esquema aplicado. |
| `GET /ventas/:id` | Implementado para cabecera y lineas; MySQL pendiente. |
| `POST /pedidos/:id/venta` | Implementado con bloqueo y prevencion de doble facturacion; depende de `005`, `006`, `011` y MySQL migrado. |
| `GET /reportes/ventas` | Implementado para campos fisicos; campos inexistentes responden `422` y los PDF no son comprobantes fiscales. |

### Spec 012 — Desempeno

| Metodo y ruta | Estado actual |
|---|---|
| `GET /indicadores/ventas-comparativo` | Implementado, incluido el filtro `vendedor` (`Ventas.id_vendedor`); MySQL pendiente. |
| `GET /indicadores/pareto-productos` | Implementado con filtro `vendedor` y PDF; la rotacion historica no es calculable con el esquema. |
| `GET /indicadores/ventas-categoria` | Implementado para datos fisicos; MySQL pendiente. |
| `GET /indicadores/compras-ganancias` | Parcial: totales/stock actual disponibles; excluye compras anuladas (`Compras.estado`, migracion 012); la ganancia bruta historica no es calculable. |

### Spec 013 — Envio (extension fuera de SRS v1.0)

| Metodo y ruta | Estado actual |
|---|---|
| `GET /envio/geocodificar` | Implementado con Nominatim, cache y timeout; no se ha verificado contra la API real. |
| `GET /envio/cotizar` | Implementado con OpenRouteService si existe `OPENROUTESERVICE_API_KEY`; sin clave estima con Haversine e identifica la respuesta (`proveedor_ruta`, `aviso`). No validado en vivo. |
| `GET /envio/cotizaciones` | Implementado; requiere la tabla de migracion `008`. MySQL pendiente. |
| `PATCH /pedidos/:id/envio` | Ruta de Spec 009 para registrar transportadora/guia/flete; no es la ruta que calcula y guarda el historial de cotizacion. |
| `POST /pedidos/:id/cotizacion` | Ruta adicional en codigo: cotiza y asocia al pedido; requiere clave ORS y tabla `CotizacionEnvio`. La tabla de rutas sugeridas en Spec 013 no la enumera. |

La Spec 013 dispone de fallback Haversine cuando no existe clave ORS y la
migración oficial de cotizaciones es `008_create_cotizaciones_envio.sql`.

## SRS v1.0, otras Specs y rubrica

- Specs 001-008: consultar las secciones correspondientes de [`auditoria-bloqueos-esquema.md`](auditoria-bloqueos-esquema.md); ahi se describen rutas disponibles, brechas del esquema, datos personales, autenticacion, inventario, compras y clientes. Sus antiguos porcentajes de disponibilidad estan retirados por no representar acceptance tests actuales.
- SRS v1.0 y Specs 009-012: la comparacion esta separada arriba para pedidos, cartera, ventas e indicadores. No se infiere que una referencia de las Specs a SRS v2.0 sea requisito del SRS v1.0.
- Rúbrica SENA: **no evaluable**, archivo oficial no encontrado. Solicitarla antes de cerrar puntaje o evidencias.
- Pendientes transversales: correo (TBD-02), reglas de crédito/mora (TBD-07), fiscalidad formal, flete, anulación programada de pedidos, evidencias de ejecución real y conciliación de stock reservado.

## Secuencia manual de migraciones

Para una base donde `001` y `002` ya fueron aplicadas, la secuencia DDL propuesta es:

1. `003_create_historialcambios.sql` solo si la tabla no existe. Si ya existe, comparar todas sus columnas/tipos/FK; no asumir que `CREATE TABLE IF NOT EXISTS` la repara. Si existe parcialmente, detener y preparar una reparacion aprobada.
2. `004_add_credito_id_pedidos.sql`
3. `005_add_pedido_id_ventas.sql`
4. `006_add_pedido_id_abonos.sql`
5. `008_create_cotizaciones_envio.sql`
6. `010_add_creditos_abonos_cliente_portal.sql`
7. `011_add_pedido_venta_workflow.sql`
8. `012_completar_esquema_operaciones.sql`
9. `013_add_estado_tablas_auxiliares.sql`

`009_add_id_pedido_cotizaciones_envio.sql` es solo una consulta de validacion; no se ejecuta como migracion DDL. La migracion 008 crea `id_pedido` y su FK una sola vez. No ejecutar `001`/`002`, no mezclar carpetas de migración ni ejecutar SQL ni `schema.sql` destructivo sobre una base existente. Detalles y rollback propuesto en [`../database/PLAN_EJECUCION_MIGRACIONES.md`](../database/PLAN_EJECUCION_MIGRACIONES.md), [`../database/ROLLBACK_MIGRACIONES.md`](../database/ROLLBACK_MIGRACIONES.md) y [`../database/VALIDACIONES_PREVIAS_MIGRACIONES.sql`](../database/VALIDACIONES_PREVIAS_MIGRACIONES.sql).

## Pruebas de integracion MySQL

`npm run test:integration` requiere `NODE_ENV=test`, `DB_NAME` con sufijo `_test`, `RUN_DB_INTEGRATION=1` y `ALLOW_DB_INTEGRATION=YES`. La suite rechaza otros nombres de base antes de consultar. Resultado del 2026-12-10 en [`evidencias/integracion-mysql.txt`](evidencias/integracion-mysql.txt). La mayoria son consultas de lectura; las escrituras se ejercitan con Newman.

## Preparacion del repositorio

- Colecciones Postman generadas por `scripts/generar-postman.js` (119 peticiones; no cubren una por una las 159 rutas registradas).
- `.env.example` documenta las variables externas; las claves no se versionan.
- README de backend con instalacion nueva, migraciones y pruebas.

## Criterios de cierre

**Cumplido:** pruebas unitarias, integracion MySQL en base aislada, Newman sin fallos con reporte, y llamada real a Nominatim.

**Pendiente:** los puntos listados en el Dictamen.
