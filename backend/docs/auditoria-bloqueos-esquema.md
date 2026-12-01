# Auditoría de endpoints y bloqueos del esquema

**Estado:** auditoría de bloqueos físicos; Spec 001 se implementó en código después de la auditoría inicial. No se aplicaron cambios SQL.
**Fuentes:** `constitution.md`, las Specs 001–012, SRS v1.0 disponible,
`backend/database/schema.sql` y `backend/database/CAMBIOS.md`.

## Alcance y límites de las fuentes

- Las Specs 001–012 están disponibles, aunque varias declaran derivar del SRS
  v2.0. Ese archivo no está disponible en el workspace. Se contrastaron con el
  SRS v1.0 existente sin asumir contenido de una versión posterior.
- No se encontró un archivo de la rúbrica oficial dentro del workspace. Por ello
  no se asigna puntaje ni se afirma cumplimiento de criterios que no se pueden
  inspeccionar.
- La Spec 013 (API externa) queda fuera del alcance.
- `schema.sql` contiene un `DROP DATABASE IF EXISTS`; no es una migración y no se
  ejecutó. No se modificaron `schema.sql` ni `seed.sql`.
- El SRS v1.0 declara 14 tablas, pero enumera 15 nombres legados en inglés; el
  esquema físico actual declara 23 tablas con nombres mayoritariamente en
  español. No se asumió una equivalencia uno-a-uno ni se renombraron tablas.

## Disponibilidad de rutas en código

La disponibilidad cuenta rutas con lógica conectada en el backend. No mide
cumplimiento de todos los criterios de aceptación ni funcionamiento contra
MySQL. Spec 001 se recontó después de su implementación; los conteos de Specs
002–012 se conservan de la auditoría inicial y no han sido reestimados.

| Spec | Rutas disponibles | Total de rutas | Disponibilidad |
|---|---:|---:|---:|
| 001 — Roles y permisos | 10 | 10 | 100,0 % |
| 002 — Gestión de usuarios | 8 | 9 | 88,9 % |
| 003 — Gestión de acceso | 2 | 5 | 40,0 % |
| 004 — Categorías | 5 | 9 | 55,6 % |
| 005 — Productos e inventario | 8 | 13 | 61,5 % |
| 006 — Proveedores | 3 | 6 | 50,0 % |
| 007 — Compras | 4 | 6 | 66,7 % |
| 008 — Clientes | 5 | 6 | 83,3 % |
| 009 — Pedidos | 2 | 13 | 15,4 % |
| 010 — Créditos y abonos | 5 | 16 | 31,3 % |
| 011 — Ventas | 3 | 10 | 30,0 % |
| 012 — Desempeño | 4 | 4 | 100,0 % |
| **Total** | **59** | **107** | **55,1 %** |

El total combina una reestimación de Spec 001 con la línea base de Specs 002–012
y, por tanto, es una métrica de disponibilidad de rutas, no un porcentaje actual
de aceptación funcional. Las rutas que devuelven un bloqueo explícito no cuentan
como disponibles. No se interpreta el 100 % de la Spec 012 como cobertura
funcional completa: faltan filtros y métricas indicados en la matriz siguiente.

## Endpoints disponibles y bloqueados

### Spec 001 — Roles y permisos

- **Implementación actual:** los 10 endpoints de la tabla de API tienen sus
  capas, reglas de negocio y rutas conectadas. Se implementaron operaciones
  transaccionales y auditoría en el repositorio.
- **Pruebas con mocks:** cubren historias HU-01–HU-11, límites de usuarios
  asociados, roles base, permisos activos, último permiso, auditoría y errores.
- **Bloqueo de despliegue:** las consultas requieren la migración propuesta
  `database/migraciones/001_roles_permisos.sql`, que sigue sin aprobarse ni
  aplicarse. No se ha comprobado ninguna operación contra MySQL.
- **Funcionalidad no especificada:** HU-08 menciona crear permisos, pero no
  define endpoint ni payload; no se inventó una ruta.

### Spec 002 — Gestión de usuarios

- **Disponibles:** `POST /usuarios`, `GET /usuarios`, `GET /usuarios/:id`,
  `PUT /usuarios/:id`, `PATCH /usuarios/:id/estado`, `GET /usuarios/me`,
  `PUT /usuarios/me`, `GET /reportes/usuarios`.
- **Bloqueado:** `DELETE /usuarios/:id`.
- **Límites:** `Usuario.ubicacion` no existe. No hay relaciones físicas que
  permitan comprobar las dependencias de ventas y compras requeridas por HU-18;
  un borrado lógico no demostraría esa condición de aceptación.

### Spec 003 — Gestión de acceso

- **Disponibles:** `POST /auth/login`, `POST /auth/logout`.
- **Bloqueados:** `POST /auth/recuperar`, `POST /auth/restablecer`,
  `POST /auth/registro`.
- **Límites:** falta `TokenRecuperacion`, el transporte de correo es TBD-02 y no
  se ha resuelto la relación entre cuentas y clientes ni la activación del
  registro. La lista de revocación y el bloqueo de intentos actuales son locales
  al proceso, no persistentes entre instancias/reinicios.

### Spec 004 — Categorías

- **Disponibles:** crear categoría raíz, `GET /categorias`,
  `GET /categorias/:id`, `PATCH /categorias/:id/estado`,
  `DELETE /categorias/:id`.
- **Bloqueados:** `PATCH /categorias/:id`, `PUT /categorias/:id`,
  `GET /categorias/:id/historial`,
  `POST /categorias/:id/historial/:idHistorial/restauracion`.
- **Flujo condicional bloqueado:** crear categoría hija con
  `id_categoria_padre`.
- **Límites:** no existen `Categoria.id_categoria_padre` ni
  `HistorialCategoria`; editar sin conservar la versión anterior incumpliría la
  trazabilidad de la Spec. Además, `Categoria.nombre` y `descripcion` son
  `VARCHAR(45)`/`VARCHAR(100)` en el esquema, menores que los
  `VARCHAR(60)`/`VARCHAR(200)` del modelo lógico.

### Spec 005 — Productos e inventario

- **Disponibles:** `GET /productos`, `GET /productos/:id`,
  `GET /productos/sin-ventas`, `GET /productos/existencias-bajas`,
  `GET /productos/:id/comportamiento`, `GET /productos/:id/movimientos`,
  `GET /catalogo`, y aumentos mediante `POST /productos/:id/ajustes`.
- **Bloqueados:** `POST /productos`, `PUT /productos/:id`,
  `PATCH /productos/:id/estado`, `DELETE /productos/:id`,
  `POST /productos/:id/imagenes`.
- **Flujos condicionales bloqueados:** filtros de catálogo por talla/color y
  reducciones de inventario mediante ajustes.
- **Operaciones internas bloqueadas:** salidas y reservas del servicio de
  inventario.
- **Límites:** faltan los campos de identificación, variante, costo promedio,
  precios por tipo de cliente y reserva de la tabla `Producto`, la entidad
  `ImagenProducto`, el parámetro de márgenes y el historial de cambios. El
  modelo también solicita `stock_resultante` y `referencia_documento` en el
  kardex, no existentes en `Movimiento_Inventario`; no se asume que `motivo`
  equivalga a `observacion`. La Spec propone `Parametro.iva`, pero el esquema ya
  tiene `Impuestos.porcentaje`; se debe confirmar una única fuente tributaria y
  el papel de `Tipo_Cliente.porcentaje`. Sin `stock_reservado` no se debe tratar
  la existencia física como disponible para ventas o pedidos.

### Spec 006 — Proveedores

- **Disponibles:** `GET /proveedores`, `GET /proveedores/:id`,
  `DELETE /proveedores/:id` (solo sin compras).
- **Bloqueados:** `POST /proveedores`, `PUT /proveedores/:id`,
  `PATCH /proveedores/:id/estado`.
- **Flujo condicional bloqueado:** `GET /proveedores?estado=...`.
- **Límites:** `Proveedores` carece de razón social, régimen, ciudad, ubicación,
  dirección, datos diferenciados del contacto, estado y categoría de productos.
  No se reutilizan nombres/documentos físicos como si fueran esos atributos.

### Spec 007 — Compras

- **Disponibles:** `GET /compras`, `GET /compras/:id`,
  `GET /compras/:id/pdf`, `GET /reportes/compras`.
- **Bloqueados:** `POST /compras`, `PATCH /compras/:id/anulacion`.
- **Flujo condicional bloqueado:** filtrar compras por `estado`.
- **Límites:** faltan método de pago, estado, usuario responsable, motivo de
  anulación y fecha de compra en cabecera; también faltan estado de proveedor,
  costo promedio, precios por tipo de cliente y reserva para proteger anulaciones.
  La precisión física de `Compras.valor_total` y `Detalle_Compra.precio_total`
  también es menor que los `DECIMAL(14,2)` del modelo lógico; las líneas usan
  `precio_unitario DECIMAL(10,2)` frente a `DECIMAL(12,2)` solicitado para costo.
  Una compra parcial que solo cambie inventario no cumpliría FR-001/002/008.

### Spec 008 — Clientes

- **Disponibles:** `GET /clientes`, `GET /clientes/:id`,
  `PUT /clientes/:id` para los atributos físicos, `DELETE /clientes/:id`
  (borrado lógico) y `PATCH /clientes/:id/estado`.
- **Bloqueado:** `POST /clientes`.
- **Flujos condicionales bloqueados:** actualizar atributos no físicos.
- **Límites:** faltan razón social, domicilio, ciudad, asignación de vendedor,
  consentimiento/fecha de autorización y relación con `Usuario`. La creación no
  persiste datos personales sin su autorización.

### Spec 009 — Pedidos

- **Disponibles:** `GET /pedidos`, `GET /pedidos/:id`.
- **Bloqueados:** `POST /pedidos`, `POST /clientes/me/pedidos`,
  `GET /clientes/me/pedidos`, `POST /pedidos/:id/productos`,
  `DELETE /pedidos/:id/productos/:idProducto`,
  `PATCH /pedidos/:id/estado`, `PATCH /pedidos/:id/anulacion`,
  `GET /pedidos/:id/pdf`, `GET /pedidos/por-vencer`,
  `PATCH /pedidos/:id/envio`, `GET /reportes/pedidos`.
- **Límites:** faltan valores de cabecera y saldos, datos de envío y anulación,
  `Producto.stock_reservado`, la relación cliente-cuenta, relación pedido-crédito
  y unicidad de producto por pedido. FR-026 mantiene decisiones pendientes
  sobre almacenamiento y flete.

### Spec 010 — Créditos y abonos

- **Disponibles:** `GET /creditos`, `GET /creditos/:id`,
  `PATCH /creditos/:id/estado`, `GET /abonos`, `GET /abonos/:id`.
- **Bloqueados:** `POST /creditos`, `PATCH /creditos/:id/anulacion`,
  `GET /clientes/me/creditos`, `POST /pedidos/:id/abonos`,
  `POST /clientes/me/pedidos/:id/abonos`,
  `PATCH /abonos/:id/verificacion`, `GET /clientes/me/abonos`,
  `PATCH /abonos/:id/anulacion`, `GET /abonos/:id/pdf`,
  `GET /creditos/por-vencer`, `POST /creditos/:id/recordatorio`.
- **Flujos condicionales bloqueados:** búsqueda de crédito por código,
  filtro de abonos por estado y alcance de Vendedor/Cliente sobre su cartera.
- **Límites:** además de los campos señalados en `CAMBIOS.md`, faltan las
  relaciones de pedido y usuario-cliente; TBD-02 y TBD-07 no están resueltos.
  El SRS v1.0 describe abonos directos al crédito, mientras la Spec 010 exige
  asociarlos a pedidos. No se agrega una ruta alternativa ni se reinterpretan
  abonos sin una decisión trazable. `Credito.cupo_maximo`, `Credito.saldo_pendiente`
  y `Abonos.monto` son `DECIMAL(10,2)`, menores que los `DECIMAL(14,2)` del
  modelo lógico.

### Spec 011 — Ventas

- **Disponibles:** `GET /ventas`, `GET /ventas/:id`,
  `GET /reportes/ventas`.
- **Bloqueados:** `POST /ventas`, `PATCH /ventas/:id/confirmacion`,
  `GET /ventas/:id/comprobante.pdf`, `POST /ventas/:id/productos`,
  `DELETE /ventas/:id/productos/:idProducto`,
  `PATCH /ventas/:id/anulacion`, `POST /pedidos/:id/venta`.
- **Flujos condicionales bloqueados:** exportar campos no almacenados.
- **Límites:** faltan costo unitario histórico, vínculo a vendedor/pedido,
  subtotal/IVA, motivo de anulación y reservas seguras. TBD-03/TBD-04 impiden
  fijar una regla tributaria. `Ventas.valor_total` y `Detalle_Venta.precio_total`
  son `DECIMAL(10,2)`, frente a los `DECIMAL(14,2)` del modelo lógico. Los
  reportes PDF/XLSX existentes son internos, no comprobantes fiscales.

### Spec 012 — Desempeño

- **Disponibles:** `GET /indicadores/ventas-comparativo`,
  `GET /indicadores/pareto-productos`, `GET /indicadores/ventas-categoria`,
  `GET /indicadores/compras-ganancias`.
- **Flujo condicional bloqueado:** filtros por vendedor.
- **Límites:** la rotación con stock promedio, la ganancia bruta histórica y la
  exclusión de compras anuladas no se calculan con las columnas actuales. La
  ganancia y rotación no se reemplazan por estimaciones ficticias.

## Migraciones y cambios pendientes de aprobación

El detalle de campos, trazabilidad y orden de implementación permanece en el
documento oficial [`database/CAMBIOS.md`](../database/CAMBIOS.md). Los grupos
principales son:

1. **Roles, permisos y auditoría:** descripciones/estados, creador de rol y
   `HistorialCambios`; habilita escrituras de Spec 001 y auditoría transversal.
2. **Acceso y usuarios:** ubicación pendiente, almacenamiento persistente de
   recuperación y enlaces requeridos por el registro; además decidir persistencia
   para revocación/limitación de intentos.
3. **Categorías, productos y proveedores:** relación jerárquica e historial de
   categorías; longitudes de categoría; atributos de producto, imágenes,
   parámetro de márgenes y reservas; ficha/estado completo del proveedor.
   Resolver si `Parametro.iva` debe coexistir con `Impuestos.porcentaje` y
   precisar el uso de `Tipo_Cliente.porcentaje` antes de calcular precios.
4. **Clientes:** ficha, autorización, asignación de vendedor y relación con
   usuario.
5. **Compras, pedidos, créditos, abonos y ventas:** estado, actor, fechas,
   motivos, valores de cabecera y relaciones entre documentos; mantener todas
   las modificaciones multi-tabla en transacciones.
6. **Indicadores:** definir cómo persistir existencias históricas para la
   rotación, ampliar precisiones monetarias tras validar los datos, y aprobar
   reglas fiscales antes de habilitar IVA/comprobantes.

El DDL sigue **propuesto, no aplicado**. Antes de ejecutar cualquier migración
deben aprobarse el modelo, las relaciones y los comportamientos `ON DELETE`, así
como revisarse duplicados y acordarse backfills para columnas que deban quedar
`NOT NULL`. No se ha marcado ninguna propuesta como aplicada.

## Operaciones que sí tienen soporte físico

- Las lecturas que aparecen disponibles en las matrices consultan exclusivamente
  datos existentes y muestran sus límites mediante `meta`.
- `PATCH /creditos/:id/estado` usa `Credito.estado_credito` y no permite
  finalizar con saldo pendiente.
- Los aumentos de inventario usan `Inventario.cantidad`, bloquean la fila con
  `FOR UPDATE`, insertan `Movimiento_Inventario` y confirman ambos cambios en una
  transacción.
- No se identificó un `501` de escritura que pueda retirarse sin omitir un campo,
  regla de negocio o requisito de historial explícito. Las operaciones
  bloqueadas se mantienen hasta aprobar/aplicar el soporte necesario.

## Verificación y estado de rúbrica

Verificación ejecutada: `npm test` finalizó con 160 aprobadas, 0 fallidas y 12
pruebas de integración omitidas; comprobación de sintaxis de 168 archivos JS y
parseo de 12 colecciones Postman también aprobados. `git diff --check` señaló
espacios finales preexistentes en `009-pedidos/plan.md` y `tasks.md`, fuera de
los archivos de esta auditoría. Las pruebas de integración MySQL solo cuentan
como ejecutadas si `RUN_DB_INTEGRATION=1` se usa contra una base de pruebas
configurada; la conexión local no está confirmada.
La rúbrica oficial no está disponible en el workspace, por lo que su puntaje
queda **no evaluable**. Estructura, rutas, pruebas, SDD y API externa deben
revisarse contra el archivo oficial cuando esté disponible.
