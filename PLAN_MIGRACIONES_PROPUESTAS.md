# Propuesta de migraciones MySQL 8 — módulos 009–012

**Estado:** propuesta para revisión del equipo. No ejecutar tal cual ni aplicar antes de aprobar los bloqueos y completar las validaciones de datos.  
**Auditoría documental:** 2026-11-29. Las siete propuestas se revisaron contra CAMBIOS, el SQL oficial y las Specs correspondientes. Las validaciones SQL añadidas siguen siendo propuestas y no se ejecutaron.
**Fuentes:** [backend/database/CAMBIOS.md](./backend/database/CAMBIOS.md), [backend/database/schema.sql](./backend/database/schema.sql), [plan de 009](./009-pedidos/plan.md) y Specs 003, 005 y 008.  
**Alcance:** cambios de esquema documentados para 009–012 y dependencias explícitas de 005/008. No modifica ni reemplaza el SQL oficial.

Los identificadores `V005_001`, `V008_001`, etc. son nombres propuestos para revisión; antes de asignarlos, el equipo debe compararlos con el historial real de migraciones. Los fragmentos SQL de la sección 2 son solo propuestas de DDL. **No se ejecutaron.**

## 1. Resumen de estado

| Propuesta | Resultado de auditoría | Condición / ajuste para aplicación |
|---|---|---|
| `V008_001` — asignación de vendedor a cliente | **REQUIERE AJUSTES** | Añadir validación posterior que confirme la referencia exacta `Clientes.id_vendedor_asignado` → `Usuario(id)`. No asignar vendedores históricos sin regla aprobada. |
| `V005_001` — reserva de inventario | **BLOQUEADA** | Definir el mapeo de estados históricos y conciliar las reservas con `Inventario.cantidad` antes de aplicar la migración o activar el código relacionado. |
| `V009_001` — campos opcionales de pedido | **APROBABLE CONDICIONADA** | Verificar el esquema destino; confirmar después tipo, nulabilidad y DEFAULT de cada columna. |
| `V009_002` — indicador de envío | **BLOQUEADA** | Confirmar el contrato físico de ciudad con 008 y definir el tratamiento de pedidos históricos antes de establecer el DEFAULT. |
| `V009_003` — unicidad de detalle de pedido | **APROBABLE CONDICIONADA** | La validación previa debe devolver cero duplicados. Si devuelve filas, detenerse y obtener aprobación para su tratamiento; no borrar ni consolidar automáticamente. |
| `V010_001` — campos opcionales de crédito/abonos | **REQUIERE AJUSTES** | Añadir verificaciones previas de existencia de cada columna y posteriores de tipo, longitud, nulabilidad y DEFAULT. |
| `V011_001` — relación opcional venta-pedido | **REQUIERE AJUSTES** | Verificar previamente que `Ventas.id_pedido` no exista y que `Pedidos.id` sea PK; comprobar después la referencia exacta de la FK. |
| Campos obligatorios de pedidos, créditos, abonos y ventas | **Bloqueados** | CAMBIOS no define nulabilidad ni el backfill para registros existentes; algunos campos dependen de reglas aún no acordadas. |
| `Compras.estado`, vínculo `Clientes.id_usuario`, tablas lógicas de 003/005 | **Fuera de DDL aprobado / bloqueados** | No están documentados como migraciones completas en CAMBIOS. Faltan definición física y/o decisión del módulo responsable. |

## 2. Propuestas de DDL y resultados de auditoría

Estas propuestas conservan el DDL original y contienen únicamente tipos, nulabilidad, valores predeterminados y relaciones expresamente documentados en CAMBIOS. Los resultados de auditoría no autorizan la ejecución; los estados condicionados y bloqueados requieren cumplir las condiciones descritas.

### V008_001 — asignación de vendedor a cliente

CAMBIOS asigna esta columna al módulo 008 y especifica `INT`, `NULL` y FK a `Usuario(id)`.

```sql
ALTER TABLE Clientes
    ADD COLUMN id_vendedor_asignado INT NULL,
    ADD FOREIGN KEY (id_vendedor_asignado) REFERENCES Usuario(id);
```

**Validación previa:** comprobar que `Usuario` existe y que la versión instalada de `Clientes` no contiene ya la columna ni una relación equivalente. No asignar vendedores históricos sin una regla aprobada.

**Resultado de auditoría: REQUIERE AJUSTES.** El DDL está respaldado. La validación posterior debe confirmar la FK exacta, no solo que exista alguna restricción foránea en `Clientes`.

Validación posterior propuesta; debe devolver la relación `Clientes.id_vendedor_asignado` → `Usuario(id)`:

```sql
SELECT TABLE_NAME, COLUMN_NAME, CONSTRAINT_NAME,
       REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'Clientes'
  AND COLUMN_NAME = 'id_vendedor_asignado'
  AND REFERENCED_TABLE_NAME IS NOT NULL;
```

### V005_001 — unidades reservadas

CAMBIOS especifica `Producto.stock_reservado INT DEFAULT 0`. La existencia física continúa en `Inventario.cantidad`; no se propone una columna `Producto.stock`.

```sql
ALTER TABLE Producto
    ADD COLUMN stock_reservado INT DEFAULT 0;
```

**Resultado de auditoría: BLOQUEADA.** La definición del campo está documentada, pero el `DEFAULT 0` por sí solo no concilia las reservas de pedidos existentes. Antes de aplicar esta migración o activar el código relacionado, se debe definir el mapeo de los estados históricos de pedidos a reservas vigentes/liberadas y una conciliación verificable de las unidades reservadas frente a `Inventario.cantidad`. La propuesta no fija ese mapeo ni altera registros existentes.

**Validación previa requerida:** inspeccionar pedidos y detalles agrupados por estado y producto; confrontarlos con las existencias de `Inventario`. La consulta siguiente es un insumo para la revisión, no demuestra por sí sola cuál es la reserva que debe inicializarse. El esquema actual no permite guardar la reserva en `Producto`.

Consulta de solo lectura para preparar esa revisión:

```sql
SELECT p.estado, dp.Producto_id, SUM(dp.cantidad) AS unidades_en_pedidos
FROM Pedidos p
JOIN Detalle_pedido dp ON dp.Pedidos_id = p.id
GROUP BY p.estado, dp.Producto_id
ORDER BY p.estado, dp.Producto_id;
```

No aplicar el DDL ni activar reserva/entrega hasta que el mapeo y la conciliación estén aprobados y verificables.

### V009_001 — campos opcionales de pedido

Se incluyen únicamente campos cuya nulabilidad está expresamente indicada en CAMBIOS.

```sql
ALTER TABLE Pedidos
    ADD COLUMN fecha_confirmacion DATETIME NULL,
    ADD COLUMN transportadora VARCHAR(60) NULL,
    ADD COLUMN numero_guia VARCHAR(40) NULL,
    ADD COLUMN motivo_anulacion VARCHAR(200) NULL;
```

**Validación previa:** comparar nombres y tipos con la instalación real. Los valores históricos de confirmación, transportadora, guía y motivo no se pueden reconstruir automáticamente a partir de las columnas existentes; deben permanecer sin información si no existe una fuente aprobada.

**Resultado de auditoría: APROBABLE CONDICIONADA.** Tras confirmar el esquema destino, validar que cada columna instalada tenga el tipo, nulabilidad y DEFAULT esperados:

```sql
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'Pedidos'
  AND COLUMN_NAME IN (
      'fecha_confirmacion', 'transportadora', 'numero_guia', 'motivo_anulacion'
  )
ORDER BY COLUMN_NAME;
```

Resultados esperados: `fecha_confirmacion` `datetime`, `transportadora` `varchar(60)`, `numero_guia` `varchar(40)` y `motivo_anulacion` `varchar(200)`; todas con `IS_NULLABLE = 'YES'` y sin DEFAULT explícito (`COLUMN_DEFAULT` NULL).

### V009_002 — indicador de envío

CAMBIOS especifica `requiere_envio BOOLEAN DEFAULT FALSE`.

```sql
ALTER TABLE Pedidos
    ADD COLUMN requiere_envio BOOLEAN DEFAULT FALSE;
```

**Resultado de auditoría: BLOQUEADA.** Antes de establecer el DEFAULT, confirmar con el módulo 008 el contrato físico de ciudad —la columna no está en el SQL oficial actual— y definir cómo tratar los pedidos históricos. No se debe aceptar `FALSE` para toda la historia sin esa revisión.

**Precondición:** disponer del dato de ciudad según el contrato físico confirmado por 008. Si hay pedidos históricos que deban requerir envío, su tratamiento debe estar definido antes de aceptar el valor predeterminado para las filas existentes.

### V009_003 — unicidad de producto por pedido

CAMBIOS documenta `UNIQUE(Pedidos_id, Producto_id)` y esos nombres coinciden con el SQL original.

**Resultado de auditoría: APROBABLE CONDICIONADA.** Validación previa obligatoria; debe devolver cero filas:

```sql
SELECT Pedidos_id, Producto_id, COUNT(*) AS repeticiones
FROM Detalle_pedido
GROUP BY Pedidos_id, Producto_id
HAVING COUNT(*) > 1;
```

DDL, solo después de resolver cualquier duplicado sin pérdida de datos:

```sql
ALTER TABLE Detalle_pedido
    ADD CONSTRAINT uk_detalle_pedido UNIQUE (Pedidos_id, Producto_id);
```

No se propone borrar ni consolidar líneas duplicadas automáticamente.

Si la validación previa devuelve una o más filas, no aplicar el DDL hasta que el equipo apruebe cómo resolverlas. No se borrarán ni consolidarán registros automáticamente.

### V010_001 — campos opcionales en crédito y abonos

CAMBIOS define explícitamente estos campos como `NULL`:

```sql
ALTER TABLE Credito
    ADD COLUMN motivo_anulacion VARCHAR(200) NULL;

ALTER TABLE Abonos
    ADD COLUMN soporte_url VARCHAR(255) NULL,
    ADD COLUMN nota_credito VARCHAR(100) NULL;
```

No se propone sustituir `nota_credito` por `observaciones`; CAMBIOS señala que sus significados no son equivalentes.

**Resultado de auditoría: REQUIERE AJUSTES.** Antes del DDL, comprobar la existencia de cada columna en su tabla. Si alguna ya existe, cotejarla con la definición esperada y no volver a agregarla:

```sql
SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND (
      (TABLE_NAME = 'Credito' AND COLUMN_NAME = 'motivo_anulacion')
      OR (TABLE_NAME = 'Abonos' AND COLUMN_NAME IN ('soporte_url', 'nota_credito'))
  )
ORDER BY TABLE_NAME, COLUMN_NAME;
```

Después del DDL, verificar las definiciones instaladas:

```sql
SELECT TABLE_NAME, COLUMN_NAME, DATA_TYPE, COLUMN_TYPE,
       CHARACTER_MAXIMUM_LENGTH, IS_NULLABLE, COLUMN_DEFAULT
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND (
      (TABLE_NAME = 'Credito' AND COLUMN_NAME = 'motivo_anulacion')
      OR (TABLE_NAME = 'Abonos' AND COLUMN_NAME IN ('soporte_url', 'nota_credito'))
  )
ORDER BY TABLE_NAME, COLUMN_NAME;
```

Resultados esperados: `Credito.motivo_anulacion` `varchar(200)`, `Abonos.soporte_url` `varchar(255)` y `Abonos.nota_credito` `varchar(100)`; todas `IS_NULLABLE = 'YES'` y sin DEFAULT explícito.

### V011_001 — asociación opcional de venta a pedido

CAMBIOS define `Ventas.id_pedido INT NULL` con FK a `Pedidos(id)`. La tabla `Pedidos` existe en el SQL original, por lo que esta propuesta debe ir después de verificar que existe en el esquema destino.

```sql
ALTER TABLE Ventas
    ADD COLUMN id_pedido INT NULL,
    ADD FOREIGN KEY (id_pedido) REFERENCES Pedidos(id);
```

**Resultado de auditoría: REQUIERE AJUSTES.** Validaciones previas propuestas: confirmar que `Ventas.id_pedido` no exista y que `Pedidos.id` sea la clave primaria. La consulta de columnas debe devolver cero filas para `Ventas.id_pedido`; la de clave primaria debe devolver `Pedidos.id`.

```sql
SELECT COLUMN_NAME
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'Ventas'
  AND COLUMN_NAME = 'id_pedido';
```

```sql
SELECT kcu.TABLE_NAME, kcu.COLUMN_NAME, tc.CONSTRAINT_TYPE
FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE AS kcu
JOIN INFORMATION_SCHEMA.TABLE_CONSTRAINTS AS tc
  ON tc.CONSTRAINT_SCHEMA = kcu.CONSTRAINT_SCHEMA
 AND tc.TABLE_NAME = kcu.TABLE_NAME
 AND tc.CONSTRAINT_NAME = kcu.CONSTRAINT_NAME
WHERE kcu.CONSTRAINT_SCHEMA = DATABASE()
  AND kcu.TABLE_NAME = 'Pedidos'
  AND kcu.COLUMN_NAME = 'id'
  AND tc.CONSTRAINT_TYPE = 'PRIMARY KEY';
```

Validación posterior propuesta; debe devolver la referencia `Ventas.id_pedido` → `Pedidos(id)`:

```sql
SELECT TABLE_NAME, COLUMN_NAME, CONSTRAINT_NAME,
       REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'Ventas'
  AND COLUMN_NAME = 'id_pedido'
  AND REFERENCED_TABLE_NAME IS NOT NULL;
```

Al añadir la columna nullable, los registros preexistentes quedan sin asociación. No se asignarán pedidos retrospectivamente sin una fuente aprobada. No se añade índice único: CAMBIOS no documenta esa restricción.

## 3. Migraciones bloqueadas por datos o decisiones

Los siguientes cambios constan en CAMBIOS, pero no se presenta DDL aplicable porque faltan decisiones de nulabilidad, valores históricos o reglas de negocio. Los tipos que se mencionan a continuación son transcripción del documento, no una recomendación nueva.

### 009 — otros campos de pedido

CAMBIOS documenta:

- `metodo_pago ENUM('efectivo','transferencia','credito')`
- `subtotal`, `iva`, `total`, `saldo` como `DECIMAL(14,2)`
- `total_abonado DECIMAL(14,2) DEFAULT 0`

**Bloqueo:** no está definida la nulabilidad de varios campos ni el backfill. El valor de `total_abonado` no puede calcularse con fiabilidad desde los abonos actuales, que no guardan `id_pedido`. La interpretación de estados históricos también debe concordar con la política de vencimiento y el TBD de pedidos pagados sin recoger. No fijar nulabilidad, recalcular saldos ni cambiar estados en esta migración.

### Dependencia 005 — otros campos de producto

Además de `stock_reservado`, CAMBIOS enumera `Producto.codigo VARCHAR(20) UNIQUE`, `referencia VARCHAR(40)`, `descripcion VARCHAR(300)`, `talla VARCHAR(10)`, `color VARCHAR(30)`, `costo_promedio DECIMAL(12,2)`, `precio_mayorista DECIMAL(12,2)`, `precio_detal DECIMAL(12,2)` y `motivo_inactivacion VARCHAR(150)`.

**Bloqueo:** CAMBIOS no define nulabilidad ni una estrategia de backfill para esos campos. 005 debe confirmar el modelo y cómo conciliar `precio_compra`/`precio_venta` existentes con el costo y los precios de la Spec. `codigo` además necesita valores únicos aprobados antes de crear su restricción. No se propone DDL para estos campos en este documento.

### 010 — campos restantes de crédito y abonos

CAMBIOS documenta para `Credito`: `codigo VARCHAR(15) UNIQUE`, `dia_pago TINYINT (1–28)`, `fecha_inicio DATE`, `condiciones VARCHAR(500)` e `id_otorgado_por INT` con FK a `Usuario(id)`. `tasa_interes_mora` está pendiente de TBD-07 y se excluye.

CAMBIOS documenta para `Abonos`: `codigo VARCHAR(20) UNIQUE`, `id_pedido INT` con FK a `Pedidos(id)`, `id_cliente INT` con FK a `Clientes(id)`, `estado ENUM('pendiente','pagado','anulado') DEFAULT 'pendiente'` y `registrado_por ENUM('bodega','cliente')`.

**Bloqueos:**

- Para los códigos únicos no hay estrategia documentada para asignar valores a filas existentes.
- `id_otorgado_por`, `dia_pago` y los campos sin nulabilidad indicada necesitan definición de nulabilidad y tratamiento de créditos existentes.
- No se puede inferir si un abono histórico estaba pendiente o pagado, ni quién lo registró.
- `Abonos.Credito_id` existe actualmente como `NOT NULL`, pero los abonos se asocian a pedidos y pueden involucrar operaciones no descritas como crédito. El equipo debe decidir cómo reconciliar esa FK antes de añadir `id_pedido` e `id_cliente`.
- El código referencia `Abonos.metodo_pago`, que no está en el SQL ni en CAMBIOS. Confirmar si se usa `Metodos_de_pago_id` o si se aprueba documentar otro cambio; no agregar una columna por inferencia.

### 011 — columnas de venta y costo

CAMBIOS documenta `Ventas.subtotal` y `Ventas.iva` como `DECIMAL(14,2)`, `Ventas.id_vendedor INT` con FK a `Usuario(id)`, y `Detalle_Venta.costo_unitario DECIMAL(12,2)`.

**Bloqueos:**

- Definir nulabilidad y backfill de subtotal/IVA para ventas históricas; CAMBIOS mantiene TBD-03/TBD-04 para el régimen tributario.
- No existe una fuente documentada para asociar cada venta histórica a su vendedor.
- `costo_unitario` requiere aprobar el método de costo histórico y cómo tratar ventas ya registradas; `Producto.precio_compra` actual no prueba el costo de unidades vendidas.
- No proponer `estado` nuevo para ventas: el SQL original contempla `ACTIVA/ANULADA`, mientras la aplicación/indicadores manejan `CONFIRMADA`. Hace falta una decisión de estados antes de migrar datos o habilitar indicadores.

### 012 — compras, costos y dependencias no incluidas en CAMBIOS

- La tabla SQL `Compras` no tiene `estado`. No se propone agregarla: CAMBIOS no define tipo ni dominio de valores, y el módulo de Compras debe definir cómo se identifica una compra anulada.
- La Spec 008 incluye `id_usuario` opcional y atributos como ciudad/dirección, pero CAMBIOS solo registra `Clientes.id_vendedor_asignado`. Acordar y documentar esos campos antes de usarlos para resolver identidad o envío.
- Las Specs 003/005 describen las entidades lógicas `TokenRecuperacion`, `ImagenProducto` y `Parametro`, pero no hay definición física aprobada en CAMBIOS. No se incluyen `CREATE TABLE`.
- La Spec 005 describe `stock_resultante` y `referencia_documento` para el kardex; el SQL actual ya tiene `Movimiento_Inventario`, pero no esos campos. Reconciliar con 005 antes de proponer alteraciones.
- La Spec 005 menciona `Producto.stock`; no se agrega: contradice la fuente física `Inventario.cantidad` y la regla de no duplicar existencias.
- Comparativos por periodos, existencia promedio, exclusión de compras anuladas y PDFs son decisiones/funcionalidades, no migraciones autorizadas por CAMBIOS.

## 4. Dependencias y orden de aplicación propuesto

1. Verificar que la base instalada corresponde a `schema.sql`, revisar el registro real de migraciones y comprobar la presencia o ausencia de cada columna/restricción antes de aplicar DDL; no asumir que la copia de referencia refleja el ambiente.
2. Obtener aprobación de responsables 003, 005, 008 y Compras/007 para los bloqueos anteriores; actualizar CAMBIOS antes de añadir campos fuera de su alcance.
3. V008_001 y V005_001 no tienen dependencia directa entre sí. V008_001 requiere comprobar `Usuario(id)` y coordinar con 008; mantener los valores históricos de asignación en `NULL` si no existe una regla aprobada. V005_001 permanece bloqueada hasta definir el mapeo de estados históricos y completar la conciliación verificable de reservas; no aplicar ni activar el código antes de ello.
4. V009_001 puede considerarse después de validar el esquema destino y debe superar su comprobación posterior de tipos, nulabilidad y DEFAULT. V009_002 permanece bloqueada hasta confirmar el contrato físico de ciudad con 008 y el tratamiento de pedidos históricos.
5. Aplicar V009_003 solo si su consulta previa de duplicados devuelve cero filas; si no, detenerse y solicitar aprobación, sin borrar ni consolidar datos automáticamente.
6. V010_001 no depende de V009_001 para modificar sus tablas, pero requiere las verificaciones previas y posteriores indicadas. No avanzar con campos obligatorios ni FKs dependientes hasta aprobar el mapeo de filas históricas y `Credito_id`.
7. Aplicar V011_001 después de confirmar la existencia de `Pedidos(id)` como clave primaria y la ausencia previa de `Ventas.id_pedido`; validar después la referencia exacta de la FK. No asignar pedidos retrospectivamente.
8. Añadir el soporte de 012 solo después de resolver estado de compras y costo histórico.
9. Tras cada versión, verificar columnas, índices, FKs y conteos; desplegar el código compatible solo después de validar la migración. En MySQL, considerar que el DDL puede confirmar implícitamente: preparar respaldo y plan de recuperación por versión, no depender de una transacción que revierta `ALTER TABLE`.

## 4.1 Dependencias de exportación y almacenamiento local

- `pdfkit@0.14.0` genera los PDF requeridos por HU-21 y HU-58. Se fija una versión CommonJS compatible con Node.js 20; versiones más recientes probadas en este entorno cargaban una dependencia ESM incompatible con Jest/CommonJS.
- `exceljs` genera el Excel requerido por HU-21.
- `multer` procesa multipart para HU-34; los archivos se almacenan en disco local usando `PRODUCT_IMAGE_DIR`, configurable por entorno. Los metadatos no se consideran persistidos hasta que el equipo apruebe y aplique la tabla `ImagenProducto`.
- Estas dependencias implementan formatos y transporte solicitados por las Specs; no se ejecutó ni se autorizó ninguna migración.

## 5. Validaciones posteriores a cada migración

Las siguientes consultas son propuestas de verificación, **no ejecutadas**:

```sql
-- Confirmar columnas instaladas (reemplazar lista tras aprobar cada versión).
SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('Clientes', 'Producto', 'Pedidos', 'Detalle_pedido',
                     'Credito', 'Abonos', 'Ventas', 'Detalle_Venta')
ORDER BY TABLE_NAME, ORDINAL_POSITION;
```

```sql
-- Confirmar restricciones e índices instalados.
SELECT TABLE_NAME, CONSTRAINT_NAME, CONSTRAINT_TYPE
FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
WHERE CONSTRAINT_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('Clientes', 'Producto', 'Pedidos', 'Detalle_pedido',
                     'Credito', 'Abonos', 'Ventas', 'Detalle_Venta')
ORDER BY TABLE_NAME, CONSTRAINT_NAME;
```

```sql
-- Confirmar índices, incluidas las restricciones UNIQUE.
SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE, COLUMN_NAME, SEQ_IN_INDEX
FROM INFORMATION_SCHEMA.STATISTICS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('Clientes', 'Producto', 'Pedidos', 'Detalle_pedido',
                     'Credito', 'Abonos', 'Ventas', 'Detalle_Venta')
ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX;
```

Además, ejecutar contra una base MySQL 8 de prueba:

- Validación de FKs y restricciones únicas con registros válidos e inválidos.
- Pruebas transaccionales de reservar/liberar stock, despachar y anular, incluyendo rollback y concurrencia; comprobar `Inventario.cantidad` y `Producto.stock_reservado` sin negativos ni doble descuento.
- Pruebas de estados de abonos pendiente/pagado/anulado y consistencia de saldos de pedidos/créditos.
- Pruebas de venta vinculada a pedido, sin facturación duplicada, y sin doble descuento de inventario.
- Pruebas de indicadores solo después de aprobar los dominios de estado y costo; verificar que compras anuladas y costos se traten según la decisión aprobada.
- Regresión de suites Jest y pruebas de integración MySQL; documentar versión de MySQL, migraciones instaladas y resultados reales.

## 6. Resultados de auditoría y aprobaciones solicitadas

- **APROBABLES CONDICIONADAS:** `V009_001` (validar en destino los tipos, nulabilidad y DEFAULT) y `V009_003` (aplicar únicamente si la validación previa devuelve cero duplicados).
- **REQUIEREN AJUSTES:** `V008_001` (validación posterior de la referencia exacta a `Usuario(id)`), `V010_001` (validaciones previas y posteriores específicas) y `V011_001` (validaciones previas de columna/PK y validación posterior de la referencia exacta a `Pedidos(id)`).
- **BLOQUEADAS:** `V005_001` (mapeo de estados históricos y conciliación de reservas) y `V009_002` (contrato físico de ciudad con 008 y tratamiento de pedidos históricos antes del DEFAULT).

**Bloqueadas:** los campos restantes de pedidos, créditos, abonos y ventas; la tasa de mora TBD-07; estado de compras; costo histórico; conciliación de estados de ventas; vínculo `Clientes.id_usuario`; y tablas/columnas físicas no incluidas en CAMBIOS para 003/005/008.

Las validaciones añadidas son texto de referencia para revisión; no se ejecutaron. No se aplicaron migraciones. El SQL oficial, CAMBIOS, código y especificaciones permanecen sin cambios.
