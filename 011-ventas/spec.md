# Feature Specification: Ventas

**Feature Branch**: `011-ventas`  
**Created**: 2026-11-21  
**Status**: Clarified — implementado (backend + frontend); pendiente verificación de integración con MySQL.  
**Proyecto**: Sistema de Gestión de Compras, Inventario y Ventas (Almacén El Hueco (Medellín)) · **SRS**: `SRS-Almacen_El_hueco-v2.0.md` §4.11 · **Historias**: HU-95 – HU-103  
**Input**: "Registra las ventas (venta directa en bodega con pago inmediato o facturación de pedidos pagados), con precios por margen, IVA configurable y comprobante en PDF; permite consultar, anular y exportar las ventas. Actores: Administrador, Vendedor."

> Spec generada a partir del SRS v2.0 y de las historias de usuario del proyecto. Respeta la estructura de `spec-template.md` de spec-kit; los encabezados van en español con su equivalente en inglés. Antes de `/speckit.plan`, ejecute `/speckit.clarify` si hay marcas `[NEEDS CLARIFICATION]`.

## Clarifications

### Session 2026-12-10

- Q: (TBD-03/TBD-04) ¿Régimen tributario, IVA y factura electrónica? → A: Los precios de venta **incluyen IVA** (no se discrimina en v1). El sistema emite un **comprobante interno** en PDF (`GET /ventas/:id/comprobante.pdf`), que no es factura. La facturación electrónica DIAN queda fuera del alcance de v1.
- Q: ¿Qué precio usa la venta directa? → A: `Producto.precio_venta` vigente (spec 005), sin recargo por tipo de cliente en v1.
- Q: ¿Se puede editar una venta? → A: Solo si está ACTIVA: agregar o quitar líneas (`POST/DELETE /ventas/:id/productos`) con ajuste transaccional de inventario; anular exige motivo y devuelve las unidades.

## Escenarios de usuario y pruebas (User Scenarios & Testing) *(obligatorio)*

### Historia 1 — Crear una venta (Prioridad: P1) · HU-95

**Como** Administrador o Vendedor, **quiero** registrar una venta con cliente y productos y emitir el comprobante, **para** respaldar formalmente la transacción.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite respaldar formalmente la transacción.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `POST /api/v1/ventas`, `PATCH /api/v1/ventas/:id/confirmacion`, `GET /api/v1/ventas/:id/comprobante.pdf` y en la pantalla «Ventas › Nueva venta», con los datos semilla, verificando los escenarios 1 a 3.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** el cliente al detal «Cliente mostrador» y dos productos disponibles, **cuando** finalizo la venta con pago en efectivo, **entonces** el sistema la confirma con código consecutivo, precio detal (margen 25 %), descuenta existencias y genera el comprobante PDF (máximo 10 MB).
2. **Dado** un cliente mayorista, **cuando** registro su venta, **entonces** se aplica el precio mayorista (margen 20 %).
3. **Dado** que falta el cliente o no hay productos, **cuando** intento finalizar, **entonces** el sistema no lo permite.

### Historia 2 — Agregar productos a una venta (Prioridad: P1) · HU-96

**Como** Administrador o Vendedor, **quiero** agregar productos a la venta antes de finalizarla, **para** actualizarla.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite actualizarla.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `POST /api/v1/ventas/:id/productos` y en la pantalla «Ventas › Nueva venta (Agregar producto)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** una venta en proceso, **cuando** agrego un producto disponible, **entonces** el subtotal, el IVA y el total se recalculan automáticamente.
2. **Dado** un producto sin existencia disponible, **cuando** intento agregarlo, **entonces** el sistema lo impide.

### Historia 3 — Quitar productos de una venta (Prioridad: P2) · HU-97

**Como** Administrador o Vendedor, **quiero** quitar productos de una venta no confirmada, **para** reflejar información confiable.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite reflejar información confiable.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `DELETE /api/v1/ventas/:id/productos/:idProducto` y en la pantalla «Ventas › Nueva venta (Quitar producto)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** una venta en proceso, **cuando** pulso el ícono de quitar de un producto, **entonces** se retira y se recalculan subtotal, IVA y total.
2. **Dado** una venta confirmada, **cuando** intento quitar un producto, **entonces** el sistema lo impide.

### Historia 4 — Listar ventas (Prioridad: P1) · HU-98

**Como** Administrador o Vendedor, **quiero** ver el historial de ventas, **para** tenerlas organizadas.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite tenerlas organizadas.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/ventas?page&limit&desde&hasta&cliente&estado` y en la pantalla «Ventas (listado)», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** ventas, **cuando** abro Ventas, **entonces** veo código, fecha, cliente, total, método de pago y estado, con filtros por fecha, cliente o estado.

### Historia 5 — Buscar ventas (Prioridad: P2) · HU-99

**Como** Administrador o Vendedor, **quiero** buscar ventas por id, cliente o fecha con filtros combinados, **para** encontrar rápidamente una venta.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite encontrar rápidamente una venta.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/ventas?q&cliente&fecha` y en la pantalla «Ventas (buscador)», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** el buscador, **cuando** escribo parte del cliente y elijo una fecha, **entonces** los resultados se filtran en tiempo real combinando ambos criterios.

### Historia 6 — Generar el PDF de las ventas (Prioridad: P2) · HU-100

**Como** Administrador, **quiero** generar un PDF con las ventas filtradas, **para** obtener un reporte detallado.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite obtener un reporte detallado.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/reportes/ventas?desde&hasta&cliente&formato=pdf` y en la pantalla «Ventas (Exportar PDF)», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** ventas filtradas, **cuando** genero el PDF, **entonces** descargo un archivo de máximo 10 MB con el encabezado de la empresa y su logo, el detalle de las ventas y los totales.

### Historia 7 — Anular una venta (Prioridad: P1) · HU-101

**Como** Administrador, **quiero** anular una venta con error, **para** corregir errores o cancelaciones.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite corregir errores o cancelaciones.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `PATCH /api/v1/ventas/:id/anulacion` y en la pantalla «Ventas › Detalle (Anular)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** una venta confirmada, **cuando** la anulo con motivo y confirmo, **entonces** queda anulada con trazabilidad (usuario, fecha, motivo) y las existencias se devuelven.
2. **Dado** un usuario sin el permiso «ventas_anular», **cuando** intenta anular, **entonces** el sistema responde 403.

### Historia 8 — Ver el detalle y exportar ventas a Excel (Prioridad: P3) · HU-102

**Como** Administrador, **quiero** ver el detalle de las ventas y exportarlas a Excel con los campos que elija, **para** analizarlas en hojas de cálculo.

**Por qué esta prioridad (Why this priority)**: Prioridad Baja en el backlog del proyecto. Aporta valor porque permite analizarlas en hojas de cálculo.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/ventas/:id`, `GET /api/v1/reportes/ventas?formato=xlsx&campos` y en la pantalla «Ventas › Detalle; Ventas (Exportar Excel)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** una venta, **cuando** abro su detalle, **entonces** veo cliente, vendedor, productos, precios, IVA, total, método de pago y estado.
2. **Dado** ventas filtradas, **cuando** elijo los campos y exporto, **entonces** descargo un .xlsx de máximo 10 MB solo con esos campos, sin depender de complementos externos.

### Historia 9 — Facturar un pedido (Prioridad: P1) · HU-103

**Como** Administrador o Vendedor, **quiero** convertir un pedido pagado o a crédito en venta con su comprobante, **para** que el pedido quede registrado como venta y se descuente el inventario.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite que el pedido quede registrado como venta y se descuente el inventario.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `POST /api/v1/pedidos/:id/venta` y en la pantalla «Pedidos › Detalle (Facturar)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un pedido pagado en su totalidad o a crédito, **cuando** lo facturo, **entonces** se crea la venta confirmada con sus productos y precios, se emite el comprobante y el pedido queda listo para entregar o enviar.
2. **Dado** un pedido con saldo sin crédito, **cuando** intento facturarlo, **entonces** el sistema lo impide.

### Casos límite (Edge Cases)

- Venta de un producto cuyo stock se agotó mientras se armaba la venta: al confirmar, 409 con las unidades disponibles.
- Venta a un cliente desconocido en bodega: se registra al cliente genérico «Cliente mostrador» al detal.

## Requerimientos (Requirements) *(obligatorio)*

### Requerimientos funcionales (Functional Requirements)

- **FR-001**: El sistema DEBE registrar ventas con cliente y uno o más productos con cantidades, aplicando el precio según el tipo de cliente. *(RF-VEN-01 · HU-95)*
- **FR-002**: El sistema DEBE confirmar la venta descontando existencias y generando el comprobante digital en PDF. *(RF-VEN-02 · HU-95)*
- **FR-003**: El sistema DEBE exigir cliente y productos antes de finalizar. *(RF-VEN-03 · HU-95)*
- **FR-004**: El sistema DEBE agregar productos con existencia disponible a ventas en proceso, recalculando subtotal, IVA y total. *(RF-VEN-04 · HU-96)*
- **FR-005**: El sistema DEBE quitar productos solo de ventas no confirmadas, recalculando subtotal, IVA y total. *(RF-VEN-05 · HU-97)*
- **FR-006**: El sistema DEBE listar las ventas con código, fecha, cliente, total, método de pago y estado, filtrables por fecha, cliente y estado. *(RF-VEN-06 · HU-98)*
- **FR-007**: El sistema DEBE buscar ventas por id, cliente y fecha en tiempo real con filtros combinados. *(RF-VEN-07 · HU-99)*
- **FR-008**: El sistema DEBE generar un PDF descargable de las ventas filtradas con encabezado y logo de la empresa, de máximo 10 MB. *(RF-VEN-08 · HU-100)*
- **FR-009**: El sistema DEBE anular ventas con confirmación y motivo, dejando trazabilidad y devolviendo las existencias, solo para usuarios con permiso. *(RF-VEN-09 · HU-101)*
- **FR-010**: El sistema DEBE mostrar el detalle de cada venta. *(RF-VEN-10 · HU-102)*
- **FR-011**: El sistema DEBE exportar las ventas filtradas a .xlsx con los campos seleccionados por el usuario, de máximo 10 MB. *(RF-VEN-11 · HU-102)*
- **FR-012**: El sistema DEBE crear la venta confirmada a partir de un pedido pagado o a crédito, con sus productos y precios, y emitir el comprobante. *(RF-VEN-12 · HU-103)*
- **FR-013**: El sistema DEBE impedir facturar pedidos con saldo pendiente que no sean a crédito. *(RF-VEN-13 · HU-103)*
- **FR-014**: Los precios incluyen IVA; se emite un comprobante interno (no factura). La facturación electrónica DIAN queda fuera de v1 (ver Clarifications 2026-12-10, TBD-03/TBD-04).

### Requerimientos no funcionales aplicables

Aplican todos los principios de `constitution.md` y los RNF transversales del SRS §5. En particular:

- **RNF-SAF-01**: El sistema no debe permitir vender, separar ni despachar más unidades que la existencia disponible, porque comprometer mercancía inexistente genera pérdidas y reclamos.
- **RNF-SAF-02**: Ninguna anulación (compra, pedido, venta, abono) debe dejar existencias o saldos inconsistentes: el ajuste de inventario y de cartera ocurre en la misma transacción que la anulación.
- **RNF-USA-02**: La búsqueda de productos al armar pedidos y ventas debe filtrar mientras se escribe (desde el segundo carácter) y permitir agregar el producto con el teclado.
- **RNF-REN-02**: Los PDF de pedidos, abonos y compras deben generarse en 5 s o menos y no superar 10 MB; los reportes de ventas en PDF y Excel, 10 MB.

### Entidades clave (Key Entities)

- **Venta**: Transacción de venta. Atributos: id_venta, codigo, id_cliente, id_pedido, id_vendedor, metodo_pago, fecha, subtotal, iva, total, estado, motivo_anulacion.
- **VentaDetalle**: Producto vendido. Atributos: id_detalle, id_venta, id_producto, cantidad, precio_unitario, costo_unitario, subtotal.

## Criterios de éxito (Success Criteria) *(obligatorio)*

### Resultados medibles (Measurable Outcomes)

- **SC-001**: El margen de cada venta coincide con el configurado (20 % / 25 %) en el 100 % de las pruebas.
- **SC-002**: El comprobante de venta se genera en menos de 5 segundos.

## Supuestos (Assumptions)

- Se implementa después de (o junto con) las specs: 005-productos, 008-clientes, 009-pedidos.
- La autenticación JWT y la autorización por permisos están disponibles (spec de acceso); mientras no lo estén, los endpoints se prueban con un usuario semilla.

## Insumos para `/speckit.plan` (no normativo)

Detalle orientativo para el plan técnico. No reemplaza las decisiones del plan, pero cualquier desviación debe quedar justificada en `plan.md`.

**API REST sugerida** (base `/api/v1`, sobre `{ ok, data, meta, error }`):

| Método | Ruta | Propósito | HU |
|---|---|---|---|
| POST | `/api/v1/ventas` | Crear una venta | HU-95 |
| PATCH | `/api/v1/ventas/:id/confirmacion` | Actualizar confirmacion | HU-95 |
| GET | `/api/v1/ventas/:id/comprobante.pdf` | Listar o consultar comprobante.pdf | HU-95 |
| POST | `/api/v1/ventas/:id/productos` | Agregar productos a una venta | HU-96 |
| DELETE | `/api/v1/ventas/:id/productos/:idProducto` | Quitar productos de una venta | HU-97 |
| GET | `/api/v1/ventas?page&limit&desde&hasta&cliente&estado` | Listar ventas | HU-98 |
| GET | `/api/v1/ventas?q&cliente&fecha` | Buscar ventas | HU-99 |
| GET | `/api/v1/reportes/ventas?desde&hasta&cliente&formato=pdf` | Generar el PDF de las ventas | HU-100 |
| PATCH | `/api/v1/ventas/:id/anulacion` | Anular una venta | HU-101 |
| GET | `/api/v1/ventas/:id` | Ver el detalle y exportar ventas a Excel | HU-102 |
| GET | `/api/v1/reportes/ventas?formato=xlsx&campos` | Listar o consultar ventas | HU-102 |
| POST | `/api/v1/pedidos/:id/venta` | Facturar un pedido | HU-103 |

**Pantallas (frontend vanilla):**

- Ventas › Nueva venta — HU-95
- Ventas › Nueva venta (Agregar producto) — HU-96
- Ventas › Nueva venta (Quitar producto) — HU-97
- Ventas (listado) — HU-98
- Ventas (buscador) — HU-99
- Ventas (Exportar PDF) — HU-100
- Ventas › Detalle (Anular) — HU-101
- Ventas › Detalle; Ventas (Exportar Excel) — HU-102
- Pedidos › Detalle (Facturar) — HU-103

**Modelo de datos (lógico):**

*Venta*

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_venta | INT | PK |
| codigo | VARCHAR(20) | consecutivo único |
| id_cliente | INT | FK |
| id_pedido | INT | FK, opcional |
| id_vendedor | INT | FK |
| metodo_pago | ENUM('efectivo','transferencia','credito') |  |
| fecha | DATETIME |  |
| subtotal | DECIMAL(14,2) |  |
| iva | DECIMAL(14,2) |  |
| total | DECIMAL(14,2) |  |
| estado | ENUM('en_proceso','confirmada','anulada') |  |
| motivo_anulacion | VARCHAR(200) |  |

*VentaDetalle*

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_detalle | INT | PK |
| id_venta | INT | FK |
| id_producto | INT | FK |
| cantidad | INT | > 0 |
| precio_unitario | DECIMAL(12,2) |  |
| costo_unitario | DECIMAL(12,2) | para margen |
| subtotal | DECIMAL(14,2) |  |

**Reglas de negocio:**

- **RN-22**: El precio unitario es el del tipo de cliente; el IVA se calcula con la tarifa configurada (TBD-04); el total lo calcula el servidor.
- **RN-23**: Solo se agregan o quitan productos de una venta en proceso; al confirmarla se descuentan existencias y se emite el comprobante; al anularla se devuelven.

**Validaciones de campos por historia:**

- HU-95: id_cliente (activo o cliente mostrador); productos (≥1): cantidad (> 0, ≤ disponible); metodo_pago (efectivo | transferencia)

## Pantallas (UI) — Frontend *(Atomic Design, vanilla)*

| Vista | Archivo | Roles |
|-------|---------|-------|
| Ventas | `FRONTEND/src/pages/ventas/ventas.html` | Administrador, Vendedor |

**Endpoints consumidos** (solo desde `FRONTEND/src/services/*.js`): `GET /ventas`, `POST /ventas`, `GET /ventas/:id`, `POST /ventas/:id/productos`, `DELETE /ventas/:id/productos/:idProducto`, `PATCH /ventas/:id/confirmacion`, `PATCH /ventas/:id/anulacion`, `GET /ventas/:id/comprobante.pdf`, `GET /clientes`, `GET /productos`.

**Componentes**: tabla-datos (ventas y detalle), barra-filtros (código, cliente, estado, fechas), formulario-entidad con líneas y precio por línea, ficha-entidad, dialogo.

**Interacciones**:
- Registrar una venta con varias líneas; el precio de cada línea se muestra al elegir el producto.
- En el detalle de una venta activa, agregar y quitar productos; el total se recalcula (HU-96 y HU-97).
- Confirmar, descargar el comprobante y anular (solo Administrador) con motivo.

**Estados de pantalla**: cargando (bloque `data-estado="cargando"`), vacío, error (mensaje y código de la API) y datos; paginación con `meta.page/limit/total`.

**Errores**: 401 → cierre de sesión y redirección a `login.html?motivo=sesion-expirada`; 403 → alerta «No tiene permisos…» o bloque 403 si el rol no puede ver la vista; 422 → error junto a cada campo (`details[].campo`) y alerta del formulario; 404/409 → alerta con el mensaje y el código de la API; 5xx → alerta con el código.

**Pruebas de UI**: checklist en `FRONTEND/docs/pruebas-ui.md` (éxito, error, responsive) y capturas en `FRONTEND/docs/capturas/`.

## Trazabilidad

| Historia spec | HU | RF | Excel |
|---|---|---|---|
| 1 | HU-95 | RF-VEN-01, RF-VEN-02, RF-VEN-03 | HU_81 |
| 2 | HU-96 | RF-VEN-04 | HU_79 |
| 3 | HU-97 | RF-VEN-05 | HU_80 |
| 4 | HU-98 | RF-VEN-06 | HU_75 |
| 5 | HU-99 | RF-VEN-07 | HU_76 |
| 6 | HU-100 | RF-VEN-08 | HU_77 |
| 7 | HU-101 | RF-VEN-09 | HU_78 |
| 8 | HU-102 | RF-VEN-10, RF-VEN-11 | HU_82 |
| 9 | HU-103 | RF-VEN-12, RF-VEN-13 | Inferida (ficha) |

