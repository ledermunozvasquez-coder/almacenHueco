# Feature Specification: Compras

**Feature Branch**: `007-compras`  
**Created**: 2026-11-21  
**Status**: Clarified — implementado (backend + frontend); pendiente verificación de integración con MySQL.  
**Proyecto**: Sistema de Gestión de Compras, Inventario y Ventas (Almacén El Hueco (Medellín)) · **SRS**: `SRS-Almacen_El_hueco-v2.0.md` §4.7 · **Historias**: HU-52 – HU-59  
**Input**: "Registra las compras a proveedores con sus productos, cantidades y costos, actualiza existencias y costo promedio, y permite consultar, anular y documentar en PDF cada compra. Actores: Administrador, Vendedor."

> Spec generada a partir del SRS v2.0 y de las historias de usuario del proyecto. Respeta la estructura de `spec-template.md` de spec-kit; los encabezados van en español con su equivalente en inglés. Antes de `/speckit.plan`, ejecute `/speckit.clarify` si hay marcas `[NEEDS CLARIFICATION]`.

## Clarifications

### Session 2026-12-10

- Q: ¿Qué efectos tiene registrar una compra? → A: En una sola transacción: cabecera (código `COMP-NNN`), detalle, entrada de inventario con su movimiento y actualización del costo del producto.
- Q: ¿Qué pasa al anular una compra? → A: Se revierte la entrada de inventario. Si esas unidades ya se vendieron o reservaron → 409 `STOCK_INSUFICIENTE_PARA_ANULAR`. Una compra anulada no se anula otra vez (409 `COMPRA_YA_ANULADA`).
- Q: ¿Se permiten productos repetidos o proveedores inactivos? → A: No: 422 `PRODUCTO_REPETIDO`; proveedor inexistente → 422, inactivo → 409.

## Escenarios de usuario y pruebas (User Scenarios & Testing) *(obligatorio)*

### Historia 1 — Crear una compra (Prioridad: P1) · HU-52

**Como** Administrador, **quiero** registrar una compra con proveedor, método de pago, fecha y productos, **para** adquirir los productos que necesita el negocio.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite adquirir los productos que necesita el negocio.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `POST /api/v1/compras` y en la pantalla «Compras › Nueva compra», con los datos semilla, verificando los escenarios 1 a 3.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** el proveedor (lista buscable), método de pago, fecha de compra no futura y al menos un producto con cantidad y costo, **cuando** confirmo, **entonces** el sistema registra la compra con código consecutivo, suma las existencias, recalcula el costo promedio y precios y muestra «Se ha registrado correctamente la compra».
2. **Dado** un total de 0, una fecha futura o sin productos, **cuando** confirmo, **entonces** veo «No se ha podido registrar la compra» con el motivo (422).
3. **Dado** un proveedor inactivo, **cuando** lo busco, **entonces** no aparece en la lista.

### Historia 2 — Gestionar los productos de la compra (Prioridad: P1) · HU-53

**Como** Administrador, **quiero** agregar productos a la compra, ajustar sus unidades y quitarlos antes de guardar, **para** relacionar correctamente los productos comprados.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite relacionar correctamente los productos comprados.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `(parte de` y en la pantalla «Compras › Nueva compra (tabla de productos)», con los datos semilla, verificando los escenarios 1 a 4.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** la compra en edición, **cuando** agrego un producto, **entonces** aparece en la tabla con nombre, costo, cantidad y acciones, y el total se recalcula.
2. **Dado** un producto en la tabla, **cuando** aumento o disminuyo unidades o lo quito (con confirmación), **entonces** el total se actualiza.
3. **Dado** que agrego un producto ya incluido, **cuando** lo selecciono, **entonces** se suman las cantidades en la misma línea.
4. **Dado** una compra ya registrada, **cuando** intento quitarle productos, **entonces** el sistema lo impide (se anula la compra completa).

### Historia 3 — Listar compras (Prioridad: P1) · HU-54

**Como** Administrador o Vendedor, **quiero** ver las compras realizadas, **para** gestionar el inventario.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite gestionar el inventario.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/compras?page&limit&estado` y en la pantalla «Compras (listado)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** compras, **cuando** abro Compras, **entonces** veo código, fecha, proveedor, total y estado con etiqueta de color, en orden descendente, paginados, con textos largos truncados.
2. **Dado** que no hay compras, **cuando** abro la lista, **entonces** veo «No hay compras aún».

### Historia 4 — Buscar compras (Prioridad: P2) · HU-55

**Como** Administrador o Vendedor, **quiero** buscar compras por código, fecha, proveedor o total, **para** hacer seguimiento a las adquisiciones.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite hacer seguimiento a las adquisiciones.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/compras?q&proveedor&desde&hasta` y en la pantalla «Compras (buscador)», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** el buscador, **cuando** busco por proveedor y fecha, **entonces** veo los coincidentes en menos de 3 segundos o «No se encontraron resultados».

### Historia 5 — Ver el detalle de una compra (Prioridad: P2) · HU-56

**Como** Administrador o Vendedor, **quiero** ver toda la información de una compra, **para** revisarla.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite revisarla.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/compras/:id` y en la pantalla «Compras › Detalle», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** una compra, **cuando** abro su detalle, **entonces** veo código, proveedor, método de pago, fecha de registro, fecha de compra, productos (nombre, costo, cantidad, subtotal), total y estado.

### Historia 6 — Anular una compra (Prioridad: P1) · HU-57

**Como** Administrador, **quiero** anular una compra registrada incorrectamente, **para** corregir el inventario.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite corregir el inventario.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `PATCH /api/v1/compras/:id/anulacion` y en la pantalla «Compras › Detalle (Anular)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** una compra registrada, **cuando** la busco, la selecciono y confirmo la anulación con motivo, **entonces** su estado pasa a anulada, las existencias se descuentan y veo «Se ha anulado correctamente la compra».
2. **Dado** que las unidades de la compra ya se vendieron y la existencia quedaría negativa, **cuando** intento anularla, **entonces** el sistema lo impide indicando los productos afectados (409).

### Historia 7 — Generar el PDF de una compra (Prioridad: P2) · HU-58

**Como** Administrador, **quiero** generar el PDF de una compra, **para** tener su trazabilidad.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite tener su trazabilidad.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/compras/:id/pdf` y en la pantalla «Compras › Detalle (PDF)», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** una compra, **cuando** genero el PDF, **entonces** obtengo en menos de 5 segundos un documento con número, fecha, proveedor y productos comprados.

### Historia 8 — Generar el PDF de compras de un periodo (Prioridad: P3) · HU-59

**Como** Vendedor, **quiero** generar un PDF con las compras de un mes, **para** tener un registro formal de las adquisiciones.

**Por qué esta prioridad (Why this priority)**: Prioridad Baja en el backlog del proyecto. Aporta valor porque permite tener un registro formal de las adquisiciones.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/reportes/compras?mes&formato=pdf` y en la pantalla «Compras › Reporte del mes», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un mes, **cuando** genero el reporte, **entonces** descargo un PDF con las compras del periodo y su total en menos de 5 segundos.

### Casos límite (Edge Cases)

- El mismo producto se agrega dos veces a la compra: se suman las cantidades en una sola línea.
- Compra con fecha futura: se rechaza.

## Requerimientos (Requirements) *(obligatorio)*

### Requerimientos funcionales (Functional Requirements)

- **FR-001**: El sistema DEBE registrar compras con proveedor activo, método de pago, fecha (no futura) y uno o más productos con cantidad y costo unitario, calculando el total. *(RF-COM-01 · HU-52)*
- **FR-002**: El sistema DEBE sumar las existencias, registrar los movimientos de inventario y recalcular el costo promedio y los precios de los productos comprados en la misma transacción. *(RF-COM-02 · HU-52)*
- **FR-003**: El sistema DEBE permitir agregar, quitar (con confirmación) y ajustar unidades de productos en una compra antes de registrarla, recalculando el total y paginando la tabla. *(RF-COM-03 · HU-53)*
- **FR-004**: El sistema DEBE impedir modificar los productos de una compra ya registrada. *(RF-COM-04 · HU-53)*
- **FR-005**: El sistema DEBE listar las compras con código, fecha, proveedor, total y estado, en orden descendente por fecha, paginadas e informando cuando no haya. *(RF-COM-05 · HU-54)*
- **FR-006**: El sistema DEBE buscar compras por código, fecha, proveedor y total sin distinguir mayúsculas. *(RF-COM-06 · HU-55)*
- **FR-007**: El sistema DEBE mostrar el detalle de la compra con proveedor, método de pago, fechas, productos y total. *(RF-COM-07 · HU-56)*
- **FR-008**: El sistema DEBE anular compras con confirmación y motivo, cambiando su estado y descontando las existencias en la misma transacción. *(RF-COM-08 · HU-57)*
- **FR-009**: El sistema DEBE impedir anulaciones que dejen existencias negativas. *(RF-COM-09 · HU-57)*
- **FR-010**: El sistema DEBE generar el PDF de una compra con número, fecha, proveedor, productos y total. *(RF-COM-10 · HU-58)*
- **FR-011**: El sistema DEBE generar un PDF con las compras de un periodo mensual y su total. *(RF-COM-11 · HU-59)*

### Requerimientos no funcionales aplicables

Aplican todos los principios de `constitution.md` y los RNF transversales del SRS §5. En particular:

- **RNF-SAF-02**: Ninguna anulación (compra, pedido, venta, abono) debe dejar existencias o saldos inconsistentes: el ajuste de inventario y de cartera ocurre en la misma transacción que la anulación.
- **RNF-REN-02**: Los PDF de pedidos, abonos y compras deben generarse en 5 s o menos y no superar 10 MB; los reportes de ventas en PDF y Excel, 10 MB.

### Entidades clave (Key Entities)

- **Compra**: Compra a un proveedor. Atributos: id_compra, codigo, id_proveedor, metodo_pago, fecha_compra, fecha_registro, total, estado, motivo_anulacion, id_usuario.
- **CompraDetalle**: Producto comprado. Atributos: id_detalle, id_compra, id_producto, cantidad, costo_unitario, subtotal.

## Criterios de éxito (Success Criteria) *(obligatorio)*

### Resultados medibles (Measurable Outcomes)

- **SC-001**: Las existencias suben exactamente en las cantidades compradas en el 100 % de las pruebas.
- **SC-002**: Un PDF de compra se genera en menos de 5 segundos.

## Supuestos (Assumptions)

- Se implementa después de (o junto con) las specs: 005-productos, 006-proveedores.
- La autenticación JWT y la autorización por permisos están disponibles (spec de acceso); mientras no lo estén, los endpoints se prueban con un usuario semilla.

## Insumos para `/speckit.plan` (no normativo)

Detalle orientativo para el plan técnico. No reemplaza las decisiones del plan, pero cualquier desviación debe quedar justificada en `plan.md`.

**API REST sugerida** (base `/api/v1`, sobre `{ ok, data, meta, error }`):

| Método | Ruta | Propósito | HU |
|---|---|---|---|
| POST | `/api/v1/compras` | Crear una compra | HU-52 |
| (parte | `de` | POST /api/v1/compras) | HU-53 |
| GET | `/api/v1/compras?page&limit&estado` | Listar compras | HU-54 |
| GET | `/api/v1/compras?q&proveedor&desde&hasta` | Buscar compras | HU-55 |
| GET | `/api/v1/compras/:id` | Ver el detalle de una compra | HU-56 |
| PATCH | `/api/v1/compras/:id/anulacion` | Anular una compra | HU-57 |
| GET | `/api/v1/compras/:id/pdf` | Generar el PDF de una compra | HU-58 |
| GET | `/api/v1/reportes/compras?mes&formato=pdf` | Generar el PDF de compras de un periodo | HU-59 |

**Pantallas (frontend vanilla):**

- Compras › Nueva compra — HU-52
- Compras › Nueva compra (tabla de productos) — HU-53
- Compras (listado) — HU-54
- Compras (buscador) — HU-55
- Compras › Detalle — HU-56
- Compras › Detalle (Anular) — HU-57
- Compras › Detalle (PDF) — HU-58
- Compras › Reporte del mes — HU-59

**Modelo de datos (lógico):**

*Compra*

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_compra | INT | PK |
| codigo | VARCHAR(20) | único, consecutivo |
| id_proveedor | INT | FK, activo |
| metodo_pago | ENUM('efectivo','transferencia','credito_proveedor') |  |
| fecha_compra | DATE | ≤ hoy |
| fecha_registro | DATETIME |  |
| total | DECIMAL(14,2) | > 0, calculado |
| estado | ENUM('registrada','anulada') |  |
| motivo_anulacion | VARCHAR(200) |  |
| id_usuario | INT | FK |

*CompraDetalle*

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_detalle | INT | PK |
| id_compra | INT | FK |
| id_producto | INT | FK |
| cantidad | INT | > 0 |
| costo_unitario | DECIMAL(12,2) | > 0 |
| subtotal | DECIMAL(14,2) |  |

**Reglas de negocio:**

- **RN-11**: Una compra tiene al menos un producto; al registrarla suma existencias y recalcula el costo promedio; al anularla resta las existencias en la misma transacción.
- **RN-12**: No se anula una compra si sus unidades ya fueron vendidas o separadas y la existencia quedaría negativa.

**Validaciones de campos por historia:**

- HU-52: id_proveedor (activo); metodo_pago; fecha_compra (≤ hoy); productos (≥1): cantidad (entero > 0), costo_unitario (> 0)

## Pantallas (UI) — Frontend *(Atomic Design, vanilla)*

| Vista | Archivo | Roles |
|-------|---------|-------|
| Compras | `FRONTEND/src/pages/compras/compras.html` | Administrador (registrar y anular), Vendedor (consulta) |

**Endpoints consumidos** (solo desde `FRONTEND/src/services/*.js`): `GET /compras`, `POST /compras`, `GET /compras/:id`, `PATCH /compras/:id/anulacion`, `GET /compras/:id/pdf`, `GET /proveedores`, `GET /productos`.

**Componentes**: tabla-datos (listado y detalle), barra-filtros (texto, estado, fechas), formulario-entidad con líneas de producto clonadas de `<template id="plantilla-linea">`, ficha-entidad, dialogo con motivo.

**Interacciones**:
- Registrar una compra con varias líneas (producto, cantidad, costo); valida en el navegador que no haya productos repetidos.
- Ver detalle, descargar PDF, anular con motivo.

**Estados de pantalla**: cargando (bloque `data-estado="cargando"`), vacío, error (mensaje y código de la API) y datos; paginación con `meta.page/limit/total`.

**Errores**: 401 → cierre de sesión y redirección a `login.html?motivo=sesion-expirada`; 403 → alerta «No tiene permisos…» o bloque 403 si el rol no puede ver la vista; 422 → error junto a cada campo (`details[].campo`) y alerta del formulario; 404/409 → alerta con el mensaje y el código de la API; 5xx → alerta con el código.

**Pruebas de UI**: checklist en `FRONTEND/docs/pruebas-ui.md` (éxito, error, responsive) y capturas en `FRONTEND/docs/capturas/`.

## Trazabilidad

| Historia spec | HU | RF | Excel |
|---|---|---|---|
| 1 | HU-52 | RF-COM-01, RF-COM-02 | HU_60 |
| 2 | HU-53 | RF-COM-03, RF-COM-04 | HU_61, HU_59 |
| 3 | HU-54 | RF-COM-05 | HU_57, HU_65 |
| 4 | HU-55 | RF-COM-06 | HU_58, HU_66 |
| 5 | HU-56 | RF-COM-07 | HU_62, HU_67 |
| 6 | HU-57 | RF-COM-08, RF-COM-09 | HU_63 |
| 7 | HU-58 | RF-COM-10 | HU_64 |
| 8 | HU-59 | RF-COM-11 | HU_68 |

