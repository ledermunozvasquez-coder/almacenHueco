# Feature Specification: Productos y existencias

**Feature Branch**: `005-productos`  
**Created**: 2026-11-21  
**Status**: Clarified — implementado (backend + frontend); pendiente verificación de integración con MySQL.  
**Proyecto**: Sistema de Gestión de Compras, Inventario y Ventas (Almacén El Hueco (Medellín)) · **SRS**: `SRS-Almacen_El_hueco-v2.0.md` §4.5 · **Historias**: HU-34 – HU-44  
**Input**: "Gestiona los productos con sus características, precios y existencias hasta su descontinuación, controla el stock mínimo y publica el catálogo para los clientes. Las historias de Administrador y Vendedor sobre la misma acción se unifican; los permisos marcan las diferencias. Actores: Administrador, Vendedor, Cliente."

> Spec generada a partir del SRS v2.0 y de las historias de usuario del proyecto. Respeta la estructura de `spec-template.md` de spec-kit; los encabezados van en español con su equivalente en inglés. Antes de `/speckit.plan`, ejecute `/speckit.clarify` si hay marcas `[NEEDS CLARIFICATION]`.

## Clarifications

### Session 2026-12-10

- Q: (FR-025) ¿Regla de redondeo de precios y precio manual? → A: Precio de venta = costo × (1 + margen «Al Detal» / 100), **redondeado hacia arriba a la centena**. El Administrador puede fijar `precio_venta` manualmente, nunca por debajo del costo (422 `PRECIO_MENOR_COSTO`). Al cambiar el costo se recalcula el precio.
- Q: ¿Cuántas imágenes por producto? → A: Máximo 5, como URL http o https (422 `LIMITE_IMAGENES`). Se guardan en `ImagenProducto` (migración 012).
- Q: ¿Se puede ajustar el inventario por debajo de lo reservado por pedidos? → A: No: 409 `AJUSTE_MENOR_A_RESERVADO`.
- Q: ¿Se puede inactivar o eliminar un producto en uso? → A: Inactivar con reservas → 409 `PRODUCTO_CON_RESERVAS`; eliminar con movimientos, ventas o compras → 409 `PRODUCTO_CON_MOVIMIENTOS` (se inactiva en su lugar).
- Q: ¿El catálogo es público? → A: Sí: `GET /catalogo` no requiere sesión y muestra productos activos con talla, color e indicador de agotado.

## Escenarios de usuario y pruebas (User Scenarios & Testing) *(obligatorio)*

### Historia 1 — Crear un producto (Prioridad: P1) · HU-34

**Como** Administrador o Vendedor, **quiero** registrar un producto con código, nombre, descripción, categoría, talla, color, costo, existencia inicial, estado e imágenes, **para** ofrecer nuevos artículos a los clientes.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite ofrecer nuevos artículos a los clientes.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `POST /api/v1/productos`, `POST /api/v1/productos/:id/imagenes` y en la pantalla «Productos › Nuevo producto», con los datos semilla, verificando los escenarios 1 a 4.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** el código JSD-2045-30-AZ, nombre «Jean slim dama», categoría Dama › Jeans, talla 30, color azul, costo $ 40.000 y existencia 12, **cuando** guardo, **entonces** el sistema crea el producto activo con precio mayorista $ 48.000 y detal $ 50.000 y muestra «Producto creado exitosamente».
2. **Dado** un código ya registrado, **cuando** guardo, **entonces** el sistema lo rechaza (409).
3. **Dado** campos obligatorios vacíos, una categoría inactiva o un costo negativo, **cuando** guardo, **entonces** el sistema los señala (422).
4. **Dado** que soy Vendedor sin permiso de imágenes, **cuando** intento subir fotos, **entonces** la opción no está disponible (las imágenes las sube el Administrador).

### Historia 2 — Editar un producto (Prioridad: P1) · HU-35

**Como** Administrador o Vendedor, **quiero** editar la información de un producto, **para** mantener el catálogo actualizado.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite mantener el catálogo actualizado.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `PUT /api/v1/productos/:id` y en la pantalla «Productos › Editar», con los datos semilla, verificando los escenarios 1 a 3.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un producto seleccionado, **cuando** abro Editar, **entonces** veo sus datos actuales (nombre, descripción, categoría, costo, precios, stock y estado).
2. **Dado** cambios válidos, **cuando** confirmo «¿Realmente deseas editar la información del producto?», **entonces** se guardan y veo el mensaje de éxito; el cambio de precio queda en el historial.
3. **Dado** que intento cambiar la existencia desde Editar, **cuando** guardo, **entonces** el sistema lo impide y me remite a Ajustar existencias.

### Historia 3 — Cambiar el estado de un producto (Prioridad: P1) · HU-36

**Como** Administrador o Vendedor, **quiero** activar o inactivar un producto, **para** controlar su ciclo de vida.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite controlar su ciclo de vida.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `PATCH /api/v1/productos/:id/estado`, `GET /api/v1/productos/sin-ventas?meses=6` y en la pantalla «Productos (acción Cambiar estado)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un producto descontinuado por el proveedor o sin ventas en 6 meses, **cuando** lo inactivo con el motivo y confirmo, **entonces** deja de verse en el catálogo y de venderse, y veo el mensaje de éxito.
2. **Dado** un producto con unidades separadas en pedidos pendientes, **cuando** intento inactivarlo, **entonces** el sistema lo advierte y pide confirmación.

### Historia 4 — Listar productos (Prioridad: P1) · HU-37

**Como** Administrador o Vendedor, **quiero** ver la lista de productos con filtros, **para** gestionar su información básica.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite gestionar su información básica.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/productos?page&limit&categoria&estado` y en la pantalla «Productos (listado)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** productos, **cuando** abro Productos, **entonces** veo código, nombre, categoría, talla, color, precio detal, existencia disponible y estado, paginados de 10 en 10.
2. **Dado** la lista, **cuando** filtro por categoría y estado, **entonces** se ajusta; si soy Vendedor sin permiso de costos, no veo el costo.

### Historia 5 — Buscar productos (Prioridad: P1) · HU-38

**Como** Administrador o Vendedor, **quiero** buscar productos por código, nombre o palabras clave, **para** encontrarlos rápidamente.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite encontrarlos rápidamente.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/productos?q` y en la pantalla «Productos (buscador)», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** el buscador, **cuando** escribo «jean» o «JEAN», **entonces** veo solo los productos coincidentes en nombre, código o descripción, paginados si superan 10.

### Historia 6 — Ver el detalle de un producto (Prioridad: P2) · HU-39

**Como** Administrador o Vendedor, **quiero** ver toda la información de un producto en un modal, **para** revisarla antes de venderlo o editarlo.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite revisarla antes de venderlo o editarlo.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/productos/:id` y en la pantalla «Productos › Detalle (modal)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** la lista, **cuando** pulso Ver detalle, **entonces** se abre un modal con id, código, nombre, descripción, categoría, talla, color, precios, estado, existencia, unidades separadas e imágenes.
2. **Dado** que soy Vendedor sin permiso de costos, **cuando** abro el detalle, **entonces** no veo costo ni margen.

### Historia 7 — Analizar el comportamiento de un producto (Prioridad: P3) · HU-40

**Como** Vendedor, **quiero** ver para un rango de fechas las ventas, las variaciones de inventario y los cambios de estado de un producto, **para** definir estrategias de venta.

**Por qué esta prioridad (Why this priority)**: Prioridad Baja en el backlog del proyecto. Aporta valor porque permite definir estrategias de venta.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/productos/:id/comportamiento?desde&hasta` y en la pantalla «Productos › Detalle › Comportamiento», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un producto y un rango de fechas, **cuando** abro su comportamiento, **entonces** veo unidades vendidas por semana, movimientos de inventario paginados y cambios de estado.

### Historia 8 — Eliminar un producto (Prioridad: P3) · HU-41

**Como** Administrador o Vendedor, **quiero** eliminar un producto sin transacciones, **para** mantener depurado el catálogo.

**Por qué esta prioridad (Why this priority)**: Prioridad Baja en el backlog del proyecto. Aporta valor porque permite mantener depurado el catálogo.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `DELETE /api/v1/productos/:id` y en la pantalla «Productos (Eliminar)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un producto sin compras, pedidos ni ventas, **cuando** confirmo «¿Está seguro de que desea eliminar este producto?», **entonces** se elimina y queda registrado quién y cuándo lo eliminó.
2. **Dado** un producto con transacciones, **cuando** intento eliminarlo, **entonces** el sistema lo impide y sugiere inactivarlo (409).

### Historia 9 — Recibir alertas de existencias bajas (Prioridad: P1) · HU-42

**Como** Administrador, **quiero** ver los productos cuya existencia está por debajo del mínimo, **para** saber qué comprar sin revisar la bodega a mano.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite saber qué comprar sin revisar la bodega a mano.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/productos/existencias-bajas` y en la pantalla «Productos › Existencias bajas; Inicio (alerta)», con los datos semilla, verificando los escenarios 1 a 3.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** productos con existencia disponible menor o igual a su mínimo, **cuando** abro Existencias bajas, **entonces** los veo con existencia, mínimo, último proveedor y última fecha de compra.
2. **Dado** la lista, **cuando** pulso «Crear compra», **entonces** se abre una compra con esos productos precargados.
3. **Dado** que un producto baja del mínimo por una venta, **cuando** se registra, **entonces** aparece en la alerta del tablero.

### Historia 10 — Ajustar existencias por inventario físico (Prioridad: P2) · HU-43

**Como** Administrador, **quiero** registrar ajustes de existencias con motivo, **para** corregir diferencias entre el sistema y la bodega.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite corregir diferencias entre el sistema y la bodega.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `POST /api/v1/productos/:id/ajustes`, `GET /api/v1/productos/:id/movimientos` y en la pantalla «Productos › Ajustar existencias; Productos › Kardex», con los datos semilla, verificando los escenarios 1 a 3.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un producto con existencia 12 en el sistema y 10 en el conteo, **cuando** registro el ajuste a 10 con el motivo «Conteo físico», **entonces** la existencia queda en 10 y se registra un movimiento de ajuste de −2.
2. **Dado** un ajuste que dejaría la existencia por debajo de las unidades separadas, **cuando** lo registro, **entonces** el sistema lo impide (409).
3. **Dado** un producto, **cuando** abro su kardex, **entonces** veo todos sus movimientos con fecha, tipo, cantidad, documento y usuario.

### Historia 11 — Consultar el catálogo (Prioridad: P1) · HU-44

**Como** Cliente o Visitante, **quiero** ver el catálogo de productos disponibles con fotos, tallas, colores y precio, **para** elegir lo que voy a pedir sin esperar el catálogo por WhatsApp.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite elegir lo que voy a pedir sin esperar el catálogo por WhatsApp.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/catalogo?categoria&talla&color&q` y en la pantalla «Catálogo (público y portal del cliente)», con los datos semilla, verificando los escenarios 1 a 3.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** productos activos con existencia, **cuando** abro el catálogo, **entonces** los veo por categoría con foto, nombre, tallas y colores disponibles y el precio según mi tipo de cliente (detal para visitantes).
2. **Dado** un producto sin existencia disponible, **cuando** aparece, **entonces** se muestra «Agotado».
3. **Dado** el catálogo, **cuando** filtro por categoría, talla o color, **entonces** se ajusta.

### Casos límite (Edge Cases)

- El costo de una nueva compra cambia el costo promedio: los precios se recalculan y el cambio queda en el historial.
- Imagen mayor a 2 MB o no JPG/PNG/WEBP: se rechaza.

## Requerimientos (Requirements) *(obligatorio)*

### Requerimientos funcionales (Functional Requirements)

- **FR-001**: El sistema DEBE registrar productos con código único, nombre, descripción, categoría activa, talla, color, costo, existencia inicial, stock mínimo, estado e imágenes opcionales. *(RF-PRD-01 · HU-34)*
- **FR-002**: El sistema DEBE calcular los precios mayorista y detal con los márgenes configurados. *(RF-PRD-02 · HU-34)*
- **FR-003**: El sistema DEBE registrar la existencia inicial como movimiento de inventario. *(RF-PRD-03 · HU-34)*
- **FR-004**: El sistema DEBE permitir cargar imágenes solo a usuarios con el permiso correspondiente (JPG, PNG o WEBP, máximo 2 MB cada una). *(RF-PRD-04 · HU-34)*
- **FR-005**: El sistema DEBE permitir editar los datos del producto con el formulario precargado, confirmación y validaciones. *(RF-PRD-05 · HU-35)*
- **FR-006**: El sistema DEBE registrar en el historial los cambios de precio y costo. *(RF-PRD-06 · HU-35)*
- **FR-007**: El sistema DEBE impedir modificar la existencia por edición (solo por compras, ventas, pedidos y ajustes). *(RF-PRD-07 · HU-35)*
- **FR-008**: El sistema DEBE cambiar el estado del producto entre activo e inactivo con motivo, confirmación y mensaje de resultado, para usuarios con permiso. *(RF-PRD-08 · HU-36)*
- **FR-009**: El sistema DEBE ocultar los productos inactivos del catálogo y de las ventas y pedidos nuevos. *(RF-PRD-09 · HU-36)*
- **FR-010**: El sistema DEBE sugerir inactivar los productos sin ventas en los últimos 6 meses. *(RF-PRD-10 · HU-36)*
- **FR-011**: El sistema DEBE listar los productos con código, nombre, categoría, talla, color, precio, existencia disponible y estado, paginados y filtrables por id, nombre, categoría y estado. *(RF-PRD-11 · HU-37)*
- **FR-012**: El sistema DEBE ocultar el costo a los roles sin permiso de costos. *(RF-PRD-12 · HU-37)*
- **FR-013**: El sistema DEBE buscar productos por id, código, nombre o palabras clave sin distinguir mayúsculas, mostrando solo los coincidentes con paginación. *(RF-PRD-13 · HU-38)*
- **FR-014**: El sistema DEBE mostrar el detalle del producto en un modal con todos sus datos, existencia, unidades separadas e imágenes, ocultando costos a quien no tenga permiso. *(RF-PRD-14 · HU-39)*
- **FR-015**: El sistema DEBE mostrar para un producto y un rango de fechas las ventas, los movimientos de inventario (paginados) y los cambios de estado. *(RF-PRD-15 · HU-40)*
- **FR-016**: El sistema DEBE eliminar productos sin transacciones, con confirmación, registrando usuario y fecha, solo para roles con permiso. *(RF-PRD-16 · HU-41)*
- **FR-017**: El sistema DEBE impedir eliminar productos con transacciones asociadas. *(RF-PRD-17 · HU-41)*
- **FR-018**: El sistema DEBE listar los productos con existencia disponible igual o menor a su mínimo, con su último proveedor y fecha de compra. *(RF-PRD-18 · HU-42)*
- **FR-019**: El sistema DEBE permitir crear una compra a partir de los productos en alerta. *(RF-PRD-19 · HU-42)*
- **FR-020**: El sistema DEBE registrar ajustes de existencias con motivo obligatorio como movimientos de inventario. *(RF-PRD-20 · HU-43)*
- **FR-021**: El sistema DEBE impedir ajustes que dejen la existencia por debajo de las unidades separadas. *(RF-PRD-21 · HU-43)*
- **FR-022**: El sistema DEBE mostrar el kardex de cada producto. *(RF-PRD-22 · HU-43)*
- **FR-023**: El sistema DEBE publicar el catálogo de productos activos con fotos, tallas, colores, existencia disponible y precio según el tipo de cliente autenticado (detal para visitantes). *(RF-PRD-23 · HU-44)*
- **FR-024**: El sistema DEBE filtrar el catálogo por categoría, talla y color y marcar los productos agotados. *(RF-PRD-24 · HU-44)*
- **FR-025**: Precio = costo × (1 + margen «Al Detal»/100) redondeado hacia arriba a la centena; el Administrador puede fijar un precio manual que nunca sea menor que el costo (ver Clarifications 2026-12-10).

### Requerimientos no funcionales aplicables

Aplican todos los principios de `constitution.md` y los RNF transversales del SRS §5. En particular:

- **RNF-PRI-03**: El costo de compra y el margen de los productos solo son visibles para roles con permiso «productos.ver_costos».
- **RNF-SAF-01**: El sistema no debe permitir vender, separar ni despachar más unidades que la existencia disponible, porque comprometer mercancía inexistente genera pérdidas y reclamos.
- **RNF-USA-02**: La búsqueda de productos al armar pedidos y ventas debe filtrar mientras se escribe (desde el segundo carácter) y permitir agregar el producto con el teclado.

### Entidades clave (Key Entities)

- **Producto**: SKU: referencia + talla + color. Atributos: id_producto, codigo, referencia, nombre, descripcion, id_categoria, talla, color, costo_promedio, precio_mayorista, precio_detal, stock, stock_reservado, stock_minimo, estado, motivo_inactivacion, created_at.
- **ImagenProducto**: Foto del producto. Atributos: id_imagen, id_producto, url, orden.
- **MovimientoInventario**: Kardex. Atributos: id_movimiento, id_producto, tipo, cantidad, stock_resultante, referencia_documento, id_usuario, fecha, observacion.
- **Parametro**: Configuración de márgenes. Atributos: clave, valor.

## Criterios de éxito (Success Criteria) *(obligatorio)*

### Resultados medibles (Measurable Outcomes)

- **SC-001**: Las existencias del sistema coinciden con el conteo físico en el 100 % de las pruebas de inventario.
- **SC-002**: Un vendedor encuentra un producto por código o nombre en menos de 3 segundos.
- **SC-003**: El 100 % de los productos bajo el mínimo aparece en las alertas.

## Supuestos (Assumptions)

- Se implementa después de (o junto con) las specs: 004-categorias.
- La autenticación JWT y la autorización por permisos están disponibles (spec de acceso); mientras no lo estén, los endpoints se prueban con un usuario semilla.

## Insumos para `/speckit.plan` (no normativo)

Detalle orientativo para el plan técnico. No reemplaza las decisiones del plan, pero cualquier desviación debe quedar justificada en `plan.md`.

**API REST sugerida** (base `/api/v1`, sobre `{ ok, data, meta, error }`):

| Método | Ruta | Propósito | HU |
|---|---|---|---|
| POST | `/api/v1/productos` | Crear un producto | HU-34 |
| POST | `/api/v1/productos/:id/imagenes` | Registrar (imagenes) | HU-34 |
| PUT | `/api/v1/productos/:id` | Editar un producto | HU-35 |
| PATCH | `/api/v1/productos/:id/estado` | Cambiar el estado de un producto | HU-36 |
| GET | `/api/v1/productos/sin-ventas?meses=6` | Listar o consultar sin ventas | HU-36 |
| GET | `/api/v1/productos?page&limit&categoria&estado` | Listar productos | HU-37 |
| GET | `/api/v1/productos?q` | Buscar productos | HU-38 |
| GET | `/api/v1/productos/:id` | Ver el detalle de un producto | HU-39 |
| GET | `/api/v1/productos/:id/comportamiento?desde&hasta` | Analizar el comportamiento de un producto | HU-40 |
| DELETE | `/api/v1/productos/:id` | Eliminar un producto | HU-41 |
| GET | `/api/v1/productos/existencias-bajas` | Recibir alertas de existencias bajas | HU-42 |
| POST | `/api/v1/productos/:id/ajustes` | Ajustar existencias por inventario físico | HU-43 |
| GET | `/api/v1/productos/:id/movimientos` | Listar o consultar movimientos | HU-43 |
| GET | `/api/v1/catalogo?categoria&talla&color&q` | Consultar el catálogo | HU-44 |

**Pantallas (frontend vanilla):**

- Productos › Nuevo producto — HU-34
- Productos › Editar — HU-35
- Productos (acción Cambiar estado) — HU-36
- Productos (listado) — HU-37
- Productos (buscador) — HU-38
- Productos › Detalle (modal) — HU-39
- Productos › Detalle › Comportamiento — HU-40
- Productos (Eliminar) — HU-41
- Productos › Existencias bajas; Inicio (alerta) — HU-42
- Productos › Ajustar existencias; Productos › Kardex — HU-43
- Catálogo (público y portal del cliente) — HU-44

**Modelo de datos (lógico):**

*Producto*

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_producto | INT | PK |
| codigo | VARCHAR(20) | único |
| referencia | VARCHAR(40) |  |
| nombre | VARCHAR(100) | obligatorio |
| descripcion | VARCHAR(300) |  |
| id_categoria | INT | FK, categoría activa |
| talla | VARCHAR(10) |  |
| color | VARCHAR(30) |  |
| costo_promedio | DECIMAL(12,2) | ≥ 0 |
| precio_mayorista | DECIMAL(12,2) | calculado |
| precio_detal | DECIMAL(12,2) | calculado |
| stock | INT | ≥ 0 |
| stock_reservado | INT | ≥ 0 |
| stock_minimo | INT | por defecto 5 |
| estado | ENUM('activo','inactivo') |  |
| motivo_inactivacion | VARCHAR(150) |  |
| created_at | DATETIME |  |

*ImagenProducto*

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_imagen | INT | PK |
| id_producto | INT | FK |
| url | VARCHAR(255) |  |
| orden | TINYINT |  |

*MovimientoInventario*

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_movimiento | INT | PK |
| id_producto | INT | FK |
| tipo | ENUM('compra','venta','separacion','liberacion','anulacion','ajuste') |  |
| cantidad | INT |  |
| stock_resultante | INT |  |
| referencia_documento | VARCHAR(30) |  |
| id_usuario | INT | FK |
| fecha | DATETIME |  |
| observacion | VARCHAR(200) |  |

*Parametro*

| Atributo | Tipo | Restricciones |
|---|---|---|
| clave | VARCHAR(40) | PK (margen_mayorista, margen_detal, iva) |
| valor | DECIMAL(5,2) |  |

**Reglas de negocio:**

- **RN-06**: precio_mayorista = costo_promedio × (1 + margen_mayorista) y precio_detal = costo_promedio × (1 + margen_detal), redondeados a la centena; márgenes por defecto 20 % y 25 %.
- **RN-07**: La existencia disponible es stock − stock_reservado y nunca es negativa; todo cambio de stock genera un movimiento de inventario.
- **RN-08**: Un producto con compras, pedidos o ventas no se elimina: se inactiva; un producto inactivo no se muestra en el catálogo ni se vende.

**Validaciones de campos por historia:**

- HU-34: codigo (≤20, único); nombre (3–100); descripcion (≤300); id_categoria (activa); talla (≤10); color (≤30); costo (≥ 0); stock inicial (≥ 0, entero); stock_minimo (≥ 0); estado; imágenes (≤5, ≤2 MB)

## Pantallas (UI) — Frontend *(Atomic Design, vanilla)*

| Vista | Archivo | Roles |
|-------|---------|-------|
| Productos | `FRONTEND/src/pages/productos/productos.html` | Administrador, Vendedor (con permiso «Gestionar Productos») |
| Catálogo | `FRONTEND/src/pages/catalogo/catalogo.html` | Público |

**Endpoints consumidos** (solo desde `FRONTEND/src/services/*.js`): `GET /productos`, `POST /productos`, `PUT /productos/:id`, `PATCH /productos/:id/estado`, `DELETE /productos/:id`, `GET /productos/:id`, `POST /productos/:id/imagenes`, `POST /productos/:id/ajustes`, `GET /productos/:id/movimientos`, `GET /productos/existencias-bajas`, `GET /productos/sin-ventas`, `GET /catalogo`, `GET /categorias`.

**Componentes**: tabla-datos (productos, alertas de existencias bajas, movimientos), barra-filtros (texto, categoría, estado, talla, color), formulario-entidad (producto, ajuste, imágenes), tarjeta-producto (catálogo), plantilla tienda.

**Interacciones**:
- Crear con existencia inicial; el precio vacío se calcula en la API.
- Ajustar existencias con motivo; agregar hasta 5 URL de imagen; ver los movimientos paginados.
- Activar o inactivar con motivo; eliminar con confirmación.
- Sugeridos para inactivar: productos sin ventas en los últimos N meses (6 por defecto), con la acción «Inactivar» (HU-36).
- Catálogo público con filtros (texto, categoría, talla y color) y tarjetas clonadas de `<template>`.

**Estados de pantalla**: cargando (bloque `data-estado="cargando"`), vacío, error (mensaje y código de la API) y datos; paginación con `meta.page/limit/total`.

**Errores**: 401 → cierre de sesión y redirección a `login.html?motivo=sesion-expirada`; 403 → alerta «No tiene permisos…» o bloque 403 si el rol no puede ver la vista; 422 → error junto a cada campo (`details[].campo`) y alerta del formulario; 404/409 → alerta con el mensaje y el código de la API; 5xx → alerta con el código.

**Pruebas de UI**: checklist en `FRONTEND/docs/pruebas-ui.md` (éxito, error, responsive) y capturas en `FRONTEND/docs/capturas/`.

## Trazabilidad

| Historia spec | HU | RF | Excel |
|---|---|---|---|
| 1 | HU-34 | RF-PRD-01, RF-PRD-02, RF-PRD-03, RF-PRD-04 | HU_33, HU_40 |
| 2 | HU-35 | RF-PRD-05, RF-PRD-06, RF-PRD-07 | HU_34, HU_41 |
| 3 | HU-36 | RF-PRD-08, RF-PRD-09, RF-PRD-10 | HU_35, HU_42 |
| 4 | HU-37 | RF-PRD-11, RF-PRD-12 | HU_36, HU_43 |
| 5 | HU-38 | RF-PRD-13 | HU_37, HU_44 |
| 6 | HU-39 | RF-PRD-14 | HU_38 |
| 7 | HU-40 | RF-PRD-15 | HU_45 |
| 8 | HU-41 | RF-PRD-16, RF-PRD-17 | HU_39, HU_46 |
| 9 | HU-42 | RF-PRD-18, RF-PRD-19 | Inferida (ficha) |
| 10 | HU-43 | RF-PRD-20, RF-PRD-21, RF-PRD-22 | Inferida (ficha) |
| 11 | HU-44 | RF-PRD-23, RF-PRD-24 | Inferida (ficha) |

