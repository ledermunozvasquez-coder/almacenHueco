# CAMBIOS.md — Modificaciones al Esquema Físico

**Proyecto**: Almacén El Hueco (Medellín)  
**Especs afectadas**: 001-roles-permisos, 002-gestion-usuarios, 003-gestion-acceso, 004-categorias, 005-productos, 006-proveedores, 007-compras, 008-clientes, 009-pedidos, 010-creditos-abonos, 011-ventas, 012-desempeno
**Documento único oficial**: este archivo es la única fuente de cambios de base de datos  
**Estado**: Pendiente de revisión y ejecución sobre base de datos real  

---

## 1. Principio rector

- No se eliminan tablas ni columnas existentes.
- No se modifican datos existentes sin autorización.
- Cada cambio se documenta con: columna/tabla, justificación, requisito funcional (RF), historia de usuario (HU) o regla de negocio (RN).
- Se reutilizan columnas existentes cuando su significado es equivalente.

---

## 2. Columnas existentes reutilizadas (sin cambios)

Estas columnas del SQL original se reutilizan sin agregar equivalentes duplicadas:

| Tabla | Columna existente | Reutilizada para | Justificación |
|-------|------------------|------------------|---------------|
| Pedidos | `Usuario_id` | Vendedor del pedido | Ya referencia al usuario que registró el pedido |
| Pedidos | `fecha_vencimiento` | Vencimiento de pago (24h) | Ya existe con tipo DATETIME |
| Pedidos | `Clientes_id` | Cliente del pedido | FK existente |
| Pedidos | `estado`, `fecha_creacion`, `fecha_actualizacion`, `codigo`, `fecha_pedido`, `observaciones` | Pedidos | Columnas originales |
| Detalle_pedido | `precio_total` | Subtotal del detalle | Ya existe con el mismo significado |
| Ventas | `valor_total` | Total de venta | Ya existe con el mismo significado |
| Ventas | `Metodos_de_pago_id` | Método de pago | Ya referencia a Metodos_de_pago |
| Ventas | `Clientes_id`, `Credito_id`, `Estado`, `fecha_creacion`, `fecha_actualizacion` | Ventas | Columnas originales |
| Detalle_Venta | `precio_total` | Subtotal del detalle | Ya existe con el mismo significado |
| Credito | `cupo_maximo` | Cupo aprobado | Mismo concepto |
| Credito | `saldo_pendiente` | Saldo del crédito | Mismo concepto |
| Credito | `estado_credito` | Estado del crédito | Mismo concepto |
| Credito | `cuotas` | Plazo en meses | Mismo concepto |
| Abonos | `monto` | Valor del abono | Mismo concepto |
| Abonos | `observaciones` | Observaciones del abono | Campo libre existente |
| Abonos | `Credito_id`, `Metodos_de_pago_id`, `fecha` | Abonos | Columnas originales |
| Producto | `precio_compra`, `precio_venta`, `Categoria_id`, `Impuesto_id`, `estado`, `fecha_creacion`, `fecha_actualizacion` | Producto | Columnas originales |
| Inventario | `cantidad`, `stock_minimo`, `stock_maximo`, `fecha_actualizacion`, `Producto_id` | Inventario | Columnas originales |

---

## 3. Columnas nuevas por tabla

### 3.0 Tabla `Clientes` (coordinación con módulo 008-clientes)

| Columna | Tipo | Justificación | RF | HU | RN | Observación |
|---------|------|---------------|----|----|-----|-------------|
| `id_vendedor_asignado` | INT FK → Usuario(id), NULL | Vendedor asignado al cliente; RF-CRE-04 limita al vendedor a los créditos y abonos de sus clientes asignados | RF-CRE-04 | HU-81 | — | Pertenece al módulo 008-clientes. Coordinar con ese responsable antes de ejecutar ALTER TABLE. |

**Nota**: Esta columna es requerida por el módulo 010 (RF-CRE-04) pero su definición y población pertenecen al módulo 008-clientes.

---

### 3.1 Tabla `Producto`

| Columna | Tipo | Justificación | RF | HU | RN |
|---------|------|---------------|----|----|-----|
| `codigo` | VARCHAR(20) UNIQUE | Código SKU del producto | RF-PRD-01 | HU-34 | — |
| `referencia` | VARCHAR(40) | Modelo de prenda | SRS §6.1 | HU-34 | — |
| `descripcion` | VARCHAR(300) | Descripción del producto | RF-PRD-01 | HU-34 | — |
| `talla` | VARCHAR(10) | SKU = referencia + talla + color | SRS §6.1 | HU-34 | — |
| `color` | VARCHAR(30) | SKU = referencia + talla + color | SRS §6.1 | HU-34 | — |
| `costo_promedio` | DECIMAL(12,2) | Cálculo de precios por margen | RF-PRD-02 | HU-34 | RN-06 |
| `precio_mayorista` | DECIMAL(12,2) | Precio calculado (mayorista) | RF-PRD-02 | HU-34 | RN-06 |
| `precio_detal` | DECIMAL(12,2) | Precio calculado (detal) | RF-PRD-02 | HU-34 | RN-06 |
| `stock_reservado` | INT DEFAULT 0 | Unidades reservadas en pedidos pendientes | RF-PED-02 | HU-67 | RN-14 |
| `motivo_inactivacion` | VARCHAR(150) | Motivo de inactivación | RF-PRD-08 | HU-36 | — |

**Nota**: No se agrega `stock` en Producto porque `Inventario.cantidad` es la fuente de verdad física.  
**Nota**: No se agrega `stock_minimo` en Producto porque `Inventario.stock_minimo` ya existe.  
**Coordinación requerida**: Esta tabla pertenece al módulo 005-productos. Coordinar con ese responsable antes de ejecutar ALTER TABLE.

### 3.2 Tabla `Pedidos`

| Columna | Tipo | Justificación | RF | HU | RN |
|---------|------|---------------|----|----|-----|
| `metodo_pago` | ENUM('efectivo','transferencia','credito') | Método de pago del pedido | RF-PED-01 | HU-67 | — |
| `fecha_confirmacion` | DATETIME NULL | Fecha de confirmación del pedido | RF-PED-11 | HU-71 | — |
| `subtotal` | DECIMAL(14,2) | Subtotal del pedido | RF-PED-02 | HU-67 | — |
| `iva` | DECIMAL(14,2) | IVA calculado | RF-PED-02 | HU-67 | — |
| `total` | DECIMAL(14,2) | Total > 0 del pedido | RF-PED-02 | HU-67 | — |
| `total_abonado` | DECIMAL(14,2) DEFAULT 0 | Suma de abonos al pedido | RF-CRE-10 | HU-87 | RN-20 |
| `saldo` | DECIMAL(14,2) | Saldo pendiente del pedido | RF-PED-17 | HU-74 | — |
| `requiere_envio` | BOOLEAN DEFAULT FALSE | Cliente fuera de Medellín | RF-PED-24 | HU-78 | — |
| `transportadora` | VARCHAR(60) NULL | Nombre transportadora | RF-PED-13 | HU-71 | — |
| `numero_guia` | VARCHAR(40) NULL | Número de guía | RF-PED-13 | HU-71 | — |
| `motivo_anulacion` | VARCHAR(200) NULL | Motivo de anulación | RF-PED-18 | HU-75 | — |

### 3.3 Tabla `Detalle_pedido`

| Cambio | Justificación | RF | HU | RN |
|--------|---------------|----|----|-----|
| Restricción `UNIQUE(Pedidos_id, Producto_id)` | Evitar duplicados, permitir actualizar cantidad | RF-PED-06 | HU-69 | RN-14 |

**Nombres reales del SQL original**: `Pedidos_id` y `Producto_id`.

### 3.4 Tabla `Ventas`

| Columna | Tipo | Justificación | RF | HU | RN |
|---------|------|---------------|----|----|-----|
| `subtotal` | DECIMAL(14,2) | Subtotal de venta | RF-VEN-01 | HU-95 | RN-22 |
| `iva` | DECIMAL(14,2) | IVA calculado | RF-VEN-01 | HU-95 | RN-22 |
| `id_vendedor` | INT FK → Usuario(id) | Vendedor de la venta | RF-VEN-01 | HU-95 | — |
| `id_pedido` | INT FK → Pedidos(id) NULL | Pedido facturado (opcional) | RF-VEN-12 | HU-103 | — |

### 3.5 Tabla `Detalle_Venta`

| Columna | Tipo | Justificación | RF | HU | RN |
|---------|------|---------------|----|----|-----|
| `costo_unitario` | DECIMAL(12,2) | Costo para cálculo de margen | RF-VEN-01 | HU-95 | RN-22 |

### 3.6 Tabla `Credito`

| Columna | Tipo | Justificación | RF | HU | RN | Observación |
|---------|------|---------------|----|----|-----|-------------|
| `codigo` | VARCHAR(15) UNIQUE | Código de crédito | RF-CRE-01 | HU-80 | — | — |
| `dia_pago` | TINYINT (1–28) | Día de pago acordado | RF-CRE-01 | HU-80 | — | — |
| `fecha_inicio` | DATE | Fecha de inicio del crédito | RF-CRE-01 | HU-80 | — | — |
| `condiciones` | VARCHAR(500) | Condiciones del crédito | RF-CRE-01 | HU-80 | — | — |
| `tasa_interes_mora` | DECIMAL(5,2) NULL | Intereses de mora | RF-CRE-01 | HU-80 | — | PENDIENTE TBD-07 |
| `motivo_anulacion` | VARCHAR(200) NULL | Motivo de anulación | RF-CRE-08 | HU-85 | — | — |
| `id_otorgado_por` | INT FK → Usuario(id) | Usuario que otorgó el crédito | RF-CRE-01 | HU-80 | RN-18 | — |

**Nota**: `tasa_interes_mora` queda pendiente por TBD-07. No se implementa como regla definitiva.

### 3.7 Tabla `Abonos`

| Columna | Tipo | Justificación | RF | HU | RN | Observación |
|---------|------|---------------|----|----|-----|-------------|
| `codigo` | VARCHAR(20) UNIQUE | Código de abono | RF-CRE-10 | HU-87 | — | — |
| `id_pedido` | INT FK → Pedidos(id) | Pedido asociado al abono | RF-CRE-10 | HU-87 | RN-20 | — |
| `id_cliente` | INT FK → Clientes(id) | Cliente que paga | RF-CRE-10 | HU-87 | — | — |
| `soporte_url` | VARCHAR(255) NULL | Comprobante de transferencia | RF-CRE-10 | HU-87 | — | — |
| `estado` | ENUM('pendiente','pagado','anulado') DEFAULT 'pendiente' | Estado del abono | RF-CRE-14 | HU-88 | RN-20 | — |
| `registrado_por` | ENUM('bodega','cliente') | Quién registró el abono | RF-CRE-13 | HU-88 | — | — |
| `nota_credito` | VARCHAR(100) NULL | Nota de crédito | RF-CRE-10 | HU-87 | — | No se asume equivalente a `observaciones` |

**Nota sobre `observaciones` vs `nota_credito`**: No se asume que `observaciones` cumpla la función de `nota_credito`. Son campos con significados diferentes.

---

## 4. Modelo de inventario (única fuente de verdad)

| Concepto | Tabla | Columna | Descripción |
|----------|-------|---------|-------------|
| Stock físico total | `Inventario` | `cantidad` | Única fuente de verdad para stock físico |
| Unidades reservadas | `Producto` | `stock_reservado` | Unidades separadas en pedidos pendientes |
| Stock mínimo | `Inventario` | `stock_minimo` | Umbral de alerta (ya existe) |
| Existencia disponible | Cálculo en servicio | `Inventario.cantidad - Producto.stock_reservado` | Stock físico menos reservas |

**Relación Producto–Inventario**: 1:1, garantizada por `UNIQUE KEY uk_inventario_producto (Producto_id)` en el SQL original.

---

## 5. Estados del inventario y flujo de descuento

| Momento | Tabla | Columna | Acción |
|---------|-------|---------|--------|
| Crear pedido | `Producto` | `stock_reservado` | `+= cantidad` (reserva) |
| Confirmar pedido | `Producto` | `stock_reservado` | Sin cambio (reserva mantenida) |
| Entregar/despachar | `Producto` | `stock_reservado` | `-= cantidad` (libera reserva) |
| Entregar/despachar | `Inventario` | `cantidad` | `-= cantidad` (descuenta stock físico) |
| Anular antes de entrega | `Producto` | `stock_reservado` | `-= cantidad_total` (libera reserva, sin tocar cantidad) |
| Registrar compra | `Inventario` | `cantidad` | `+= cantidad` |
| Registrar venta | `Inventario` | `cantidad` | `-= cantidad` |
| Anular venta | `Inventario` | `cantidad` | `+= cantidad` |

**Regla crítica**: `Inventario.cantidad` se descuenta exactamente una vez, cuando el producto sale físicamente de bodega. Al convertir pedido en venta, no se descuenta dos veces.

---

## 6. SQL de cambios (para revisión antes de ejecutar)

```sql
-- Ejemplo de estructura (no ejecutar sin revisión):
-- ALTER TABLE Producto ADD COLUMN codigo VARCHAR(20) UNIQUE;
-- ALTER TABLE Producto ADD COLUMN referencia VARCHAR(40);
-- ALTER TABLE Producto ADD COLUMN descripcion VARCHAR(300);
-- ALTER TABLE Producto ADD COLUMN talla VARCHAR(10);
-- ALTER TABLE Producto ADD COLUMN color VARCHAR(30);
-- ALTER TABLE Producto ADD COLUMN costo_promedio DECIMAL(12,2);
-- ALTER TABLE Producto ADD COLUMN precio_mayorista DECIMAL(12,2);
-- ALTER TABLE Producto ADD COLUMN precio_detal DECIMAL(12,2);
-- ALTER TABLE Producto ADD COLUMN stock_reservado INT DEFAULT 0;
-- ALTER TABLE Producto ADD COLUMN motivo_inactivacion VARCHAR(150);
-- 
-- ALTER TABLE Pedidos ADD COLUMN metodo_pago ENUM('efectivo','transferencia','credito');
-- ALTER TABLE Pedidos ADD COLUMN fecha_confirmacion DATETIME NULL;
-- ALTER TABLE Pedidos ADD COLUMN subtotal DECIMAL(14,2);
-- ALTER TABLE Pedidos ADD COLUMN iva DECIMAL(14,2);
-- ALTER TABLE Pedidos ADD COLUMN total DECIMAL(14,2);
-- ALTER TABLE Pedidos ADD COLUMN total_abonado DECIMAL(14,2) DEFAULT 0;
-- ALTER TABLE Pedidos ADD COLUMN saldo DECIMAL(14,2);
-- ALTER TABLE Pedidos ADD COLUMN requiere_envio BOOLEAN DEFAULT FALSE;
-- ALTER TABLE Pedidos ADD COLUMN transportadora VARCHAR(60) NULL;
-- ALTER TABLE Pedidos ADD COLUMN numero_guia VARCHAR(40) NULL;
-- ALTER TABLE Pedidos ADD COLUMN motivo_anulacion VARCHAR(200) NULL;
-- 
-- ALTER TABLE Detalle_pedido ADD CONSTRAINT uk_detalle_pedido UNIQUE (Pedidos_id, Producto_id);
-- 
-- ALTER TABLE Ventas ADD COLUMN subtotal DECIMAL(14,2);
-- ALTER TABLE Ventas ADD COLUMN iva DECIMAL(14,2);
-- ALTER TABLE Ventas ADD COLUMN id_vendedor INT;
-- ALTER TABLE Ventas ADD COLUMN id_pedido INT;
-- ALTER TABLE Ventas ADD CONSTRAINT fk_venta_vendedor FOREIGN KEY (id_vendedor) REFERENCES Usuario(id);
-- ALTER TABLE Ventas ADD CONSTRAINT fk_venta_pedido FOREIGN KEY (id_pedido) REFERENCES Pedidos(id);
-- 
-- ALTER TABLE Detalle_Venta ADD COLUMN costo_unitario DECIMAL(12,2);
-- 
-- ALTER TABLE Credito ADD COLUMN codigo VARCHAR(15) UNIQUE;
-- ALTER TABLE Credito ADD COLUMN dia_pago TINYINT;
-- ALTER TABLE Credito ADD COLUMN fecha_inicio DATE;
-- ALTER TABLE Credito ADD COLUMN condiciones VARCHAR(500);
-- ALTER TABLE Credito ADD COLUMN tasa_interes_mora DECIMAL(5,2) NULL;
-- ALTER TABLE Credito ADD COLUMN motivo_anulacion VARCHAR(200) NULL;
-- ALTER TABLE Credito ADD COLUMN id_otorgado_por INT;
-- ALTER TABLE Credito ADD CONSTRAINT fk_credito_otorgado_por FOREIGN KEY (id_otorgado_por) REFERENCES Usuario(id);
-- 
-- ALTER TABLE Abonos ADD COLUMN codigo VARCHAR(20) UNIQUE;
-- ALTER TABLE Abonos ADD COLUMN id_pedido INT;
-- ALTER TABLE Abonos ADD COLUMN id_cliente INT;
-- ALTER TABLE Abonos ADD COLUMN soporte_url VARCHAR(255) NULL;
-- ALTER TABLE Abonos ADD COLUMN estado ENUM('pendiente','pagado','anulado') DEFAULT 'pendiente';
-- ALTER TABLE Abonos ADD COLUMN registrado_por ENUM('bodega','cliente');
-- ALTER TABLE Abonos ADD COLUMN nota_credito VARCHAR(100) NULL;
-- ALTER TABLE Abonos ADD CONSTRAINT fk_abono_pedido FOREIGN KEY (id_pedido) REFERENCES Pedidos(id);
-- ALTER TABLE Abonos ADD CONSTRAINT fk_abono_cliente FOREIGN KEY (id_cliente) REFERENCES Clientes(id);
```

---

## 7. Entidades lógicas pendientes de definición física

Las siguientes entidades aparecen en las Specs/código, pero no tienen una definición física aprobada ni están en el `schema.sql` vigente. Se documentan aquí como bloqueos; esta sección no autoriza crear tablas ni ejecutar migraciones.

| Entidad | Atributos establecidos por la fuente | Fuente | Impacto |
|---|---|---|---|
| `HistorialCategoria` | `id_historial`, `id_categoria`, `nombre_anterior`, `descripcion_anterior`, `id_usuario`, `fecha` | Spec 004 | Historial/restauración de categorías |
| `ImagenProducto` | `id_imagen`, `id_producto`, `url`, `orden` | Spec 005 | Persistencia de metadatos de imágenes |
| `TokenRecuperacion` | `id_token`, `id_usuario`, `token_hash`, `expira_en`, `usado` | Spec 003 | Recuperación segura de contraseña |
| `HistorialCambios` | `tabla`, `id_registro`, `accion`, valores anterior/nuevo, usuario y fecha | Utilidad existente; confirmar contrato con el equipo | Auditoría transversal |

No se ha aplicado DDL ni se han modificado datos. Para activar las funciones dependientes, el equipo debe aprobar y documentar las claves foráneas, comportamiento al eliminar entidades y orden de despliegue. El estado de `Compras` sigue sujeto a la decisión de la sección de bloqueos: no se añade aquí.

---

## 8. Pendientes de decisión (no implementar como regla definitiva)

| ID | Qué falta | Impacto |
|----|-----------|---------|
| TBD-02 | Mecanismo de notificaciones al correo | Notificaciones registradas pero no implementadas como envío real |
| TBD-03 / TBD-04 | Régimen tributario e IVA aplicable | Afecta cálculo de `iva` en ventas y pedidos |
| TBD-07 | Cupo máximo, documentos, intereses de mora | `tasa_interes_mora` queda pendiente |
| FR-026 | Tiempo máximo pedido pagado sin recoger; quién paga el flete | Afecta lógica de envío y anulación automática |
