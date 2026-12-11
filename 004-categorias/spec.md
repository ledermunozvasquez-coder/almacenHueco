# Feature Specification: Categorías de productos

**Feature Branch**: `004-categorias`  
**Created**: 2026-11-21  
**Status**: Clarified — implementado (backend + frontend); pendiente verificación de integración con MySQL.  
**Proyecto**: Sistema de Gestión de Compras, Inventario y Ventas (Almacén El Hueco (Medellín)) · **SRS**: `SRS-Almacen_El_hueco-v2.0.md` §4.4 · **Historias**: HU-27 – HU-33  
**Input**: "Organiza el catálogo en categorías jerárquicas (p. ej. Dama › Jeans) para facilitar la búsqueda y el control de existencias. Actores: Administrador."

> Spec generada a partir del SRS v2.0 y de las historias de usuario del proyecto. Respeta la estructura de `spec-template.md` de spec-kit; los encabezados van en español con su equivalente en inglés. Antes de `/speckit.plan`, ejecute `/speckit.clarify` si hay marcas `[NEEDS CLARIFICATION]`.

## Clarifications

### Session 2026-12-10

- Q: ¿Cuántos niveles de jerarquía se permiten? → A: Dos (categoría y subcategoría). Un tercer nivel responde 422 `JERARQUIA_MAXIMA`; una categoría no puede ser su propio padre (422 `CATEGORIA_PADRE_INVALIDA`).
- Q: ¿Dónde se guarda el historial de cambios? → A: En `HistorialCambios` (migración 003) con `tabla = 'Categoria'`. Restaurar aplica los valores anteriores y registra la acción `RESTAURAR`.
- Q: ¿Se puede asignar un padre inactivo? → A: No: 409 `CATEGORIA_PADRE_INACTIVA`.

## Escenarios de usuario y pruebas (User Scenarios & Testing) *(obligatorio)*

### Historia 1 — Agregar una categoría (Prioridad: P1) · HU-27

**Como** Administrador, **quiero** crear una categoría con nombre, descripción y categoría padre opcional, **para** organizar mejor los productos.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite organizar mejor los productos.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `POST /api/v1/categorias` y en la pantalla «Categorías › Nueva categoría», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** el nombre «Jeans», una descripción y la categoría padre «Dama», **cuando** guardo, **entonces** aparece en la lista sin recargar.
2. **Dado** un nombre vacío o ya registrado, **cuando** guardo, **entonces** el sistema muestra el mensaje correspondiente (422/409).

### Historia 2 — Listar categorías (Prioridad: P1) · HU-28

**Como** Administrador, **quiero** ver las categorías ordenadas alfabéticamente, **para** gestionarlas fácilmente.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite gestionarlas fácilmente.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/categorias?page&limit&estado` y en la pantalla «Categorías (listado)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** categorías, **cuando** abro Categorías, **entonces** veo una tabla paginada ordenada alfabéticamente con nombre, categoría padre, número de productos y estado.
2. **Dado** una categoría, **cuando** la selecciono, **entonces** veo su descripción y sus productos asociados.

### Historia 3 — Buscar categorías (Prioridad: P2) · HU-29

**Como** Administrador, **quiero** buscar categorías por id, nombre o palabra clave, **para** encontrarlas rápidamente.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite encontrarlas rápidamente.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/categorias?q` y en la pantalla «Categorías (buscador)», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** el buscador, **cuando** escribo parte del nombre, **entonces** solo se muestran las categorías coincidentes.

### Historia 4 — Ver el detalle de una categoría (Prioridad: P2) · HU-30

**Como** Administrador, **quiero** ver la información completa de una categoría, **para** conocerla en detalle.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite conocerla en detalle.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/categorias/:id`, `PATCH /api/v1/categorias/:id` y en la pantalla «Categorías › Detalle», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** una categoría, **cuando** abro su detalle, **entonces** veo sus datos, fechas de creación y última modificación y puedo editar la descripción allí mismo.

### Historia 5 — Editar una categoría (Prioridad: P2) · HU-31

**Como** Administrador, **quiero** modificar el nombre y la descripción de una categoría y poder restaurar una versión anterior, **para** corregir información.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite corregir información.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `PUT /api/v1/categorias/:id`, `GET /api/v1/categorias/:id/historial`, `POST /api/v1/categorias/:id/historial/:idHistorial/restauracion` y en la pantalla «Categorías › Editar; Categorías › Historial», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** una categoría, **cuando** cambio su nombre y guardo, **entonces** se actualiza y la versión anterior queda en el historial.
2. **Dado** el historial, **cuando** restauro una versión anterior, **entonces** la categoría recupera esos datos y la restauración también queda registrada.

### Historia 6 — Eliminar una categoría (Prioridad: P2) · HU-32

**Como** Administrador, **quiero** eliminar una categoría sin uso, **para** mantener organizada la información.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite mantener organizada la información.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `DELETE /api/v1/categorias/:id` y en la pantalla «Categorías (Eliminar)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** una categoría sin productos ni subcategorías, **cuando** la elimino y confirmo, **entonces** se elimina.
2. **Dado** una categoría con productos asociados, **cuando** intento eliminarla, **entonces** el sistema muestra la advertencia y no lo permite (409).

### Historia 7 — Cambiar el estado de una categoría (Prioridad: P1) · HU-33

**Como** Administrador, **quiero** activar o inactivar una categoría, **para** evitar que se asocien productos a categorías no disponibles.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite evitar que se asocien productos a categorías no disponibles.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `PATCH /api/v1/categorias/:id/estado` y en la pantalla «Categorías (selector de estado)», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** una categoría activa, **cuando** la inactivo con el selector, **entonces** veo «El estado de la categoría se actualizó correctamente» y ya no se ofrece al crear productos.

### Casos límite (Edge Cases)

- Ciclo en la jerarquía (una categoría como padre de su propio padre): se rechaza.
- Restaurar una versión cuyo nombre ya usa otra categoría: se rechaza (409).

## Requerimientos (Requirements) *(obligatorio)*

### Requerimientos funcionales (Functional Requirements)

- **FR-001**: El sistema DEBE crear categorías con nombre único obligatorio, descripción y categoría padre opcional. *(RF-CAT-01 · HU-27)*
- **FR-002**: El sistema DEBE mostrar la nueva categoría en la lista sin recargar la página. *(RF-CAT-02 · HU-27)*
- **FR-003**: El sistema DEBE listar las categorías paginadas y ordenadas alfabéticamente con su categoría padre, número de productos y estado. *(RF-CAT-03 · HU-28)*
- **FR-004**: El sistema DEBE buscar categorías por id, parte del nombre o palabra clave mostrando solo las coincidentes. *(RF-CAT-04 · HU-29)*
- **FR-005**: El sistema DEBE mostrar el detalle de la categoría con fechas de creación y modificación y permitir editar su descripción desde esa vista. *(RF-CAT-05 · HU-30)*
- **FR-006**: El sistema DEBE permitir editar nombre y descripción de una categoría registrando la versión anterior en el historial. *(RF-CAT-06 · HU-31)*
- **FR-007**: El sistema DEBE permitir restaurar una versión anterior de la categoría. *(RF-CAT-07 · HU-31)*
- **FR-008**: El sistema DEBE eliminar categorías sin productos ni subcategorías, previa confirmación, e impedirlo con advertencia en caso contrario. *(RF-CAT-08 · HU-32)*
- **FR-009**: El sistema DEBE cambiar el estado de una categoría entre activa e inactiva con el mensaje definido y excluir las inactivas al asociar productos. *(RF-CAT-09 · HU-33)*

### Requerimientos no funcionales aplicables

Aplican todos los principios de `constitution.md` y los RNF transversales del SRS §5.

### Entidades clave (Key Entities)

- **Categoria**: Clasificación de productos. Atributos: id_categoria, nombre, descripcion, id_categoria_padre, estado, created_at, updated_at.
- **HistorialCategoria**: Versiones anteriores. Atributos: id_historial, id_categoria, nombre_anterior, descripcion_anterior, id_usuario, fecha.

## Criterios de éxito (Success Criteria) *(obligatorio)*

### Resultados medibles (Measurable Outcomes)

- **SC-001**: El catálogo se recorre por categorías en menos de 3 clics hasta el producto.
- **SC-002**: El 100 % de las ediciones de categorías queda en el historial y puede restaurarse.

## Supuestos (Assumptions)

- Se implementa después de (o junto con) las specs: 001-roles-permisos.
- La autenticación JWT y la autorización por permisos están disponibles (spec de acceso); mientras no lo estén, los endpoints se prueban con un usuario semilla.

## Insumos para `/speckit.plan` (no normativo)

Detalle orientativo para el plan técnico. No reemplaza las decisiones del plan, pero cualquier desviación debe quedar justificada en `plan.md`.

**API REST sugerida** (base `/api/v1`, sobre `{ ok, data, meta, error }`):

| Método | Ruta | Propósito | HU |
|---|---|---|---|
| POST | `/api/v1/categorias` | Agregar una categoría | HU-27 |
| GET | `/api/v1/categorias?page&limit&estado` | Listar categorías | HU-28 |
| GET | `/api/v1/categorias?q` | Buscar categorías | HU-29 |
| GET | `/api/v1/categorias/:id` | Ver el detalle de una categoría | HU-30 |
| PATCH | `/api/v1/categorias/:id` | Actualizar parcialmente | HU-30 |
| PUT | `/api/v1/categorias/:id` | Editar una categoría | HU-31 |
| GET | `/api/v1/categorias/:id/historial` | Listar o consultar historial | HU-31 |
| POST | `/api/v1/categorias/:id/historial/:idHistorial/restauracion` | Registrar (restauracion) | HU-31 |
| DELETE | `/api/v1/categorias/:id` | Eliminar una categoría | HU-32 |
| PATCH | `/api/v1/categorias/:id/estado` | Cambiar el estado de una categoría | HU-33 |

**Pantallas (frontend vanilla):**

- Categorías › Nueva categoría — HU-27
- Categorías (listado) — HU-28
- Categorías (buscador) — HU-29
- Categorías › Detalle — HU-30
- Categorías › Editar; Categorías › Historial — HU-31
- Categorías (Eliminar) — HU-32
- Categorías (selector de estado) — HU-33

**Modelo de datos (lógico):**

*Categoria*

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_categoria | INT | PK |
| nombre | VARCHAR(60) | obligatorio, único |
| descripcion | VARCHAR(200) |  |
| id_categoria_padre | INT | FK → Categoria, opcional |
| estado | ENUM('activa','inactiva') |  |
| created_at | DATETIME |  |
| updated_at | DATETIME |  |

*HistorialCategoria*

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_historial | INT | PK |
| id_categoria | INT | FK |
| nombre_anterior | VARCHAR(60) |  |
| descripcion_anterior | VARCHAR(200) |  |
| id_usuario | INT | FK |
| fecha | DATETIME |  |

**Reglas de negocio:**

- **RN-05**: No se elimina una categoría con productos o subcategorías asociados; a una categoría inactiva no se le asocian productos nuevos.

**Validaciones de campos por historia:**

- HU-27: nombre (2–60, único); descripcion (≤200); id_categoria_padre (opcional, activa, sin ciclos)

## Pantallas (UI) — Frontend *(Atomic Design, vanilla)*

| Vista | Archivo | Roles |
|-------|---------|-------|
| Categorías | `FRONTEND/src/pages/categorias/categorias.html` | Administrador |

**Endpoints consumidos** (solo desde `FRONTEND/src/services/*.js`): `GET /categorias`, `POST /categorias`, `PUT /categorias/:id`, `PATCH /categorias/:id/estado`, `DELETE /categorias/:id`, `GET /categorias/:id/historial`, `POST /categorias/:id/historial/:idHistorial/restauracion`.

**Componentes**: tabla-datos (listado e historial), barra-filtros, formulario-entidad (select de padre solo con categorías principales activas), dialogo.

**Interacciones**:
- Crear y editar con categoría padre opcional.
- Activar o inactivar; eliminar con confirmación.
- Diálogo de historial con «Restaurar» por versión.

**Estados de pantalla**: cargando (bloque `data-estado="cargando"`), vacío, error (mensaje y código de la API) y datos; paginación con `meta.page/limit/total`.

**Errores**: 401 → cierre de sesión y redirección a `login.html?motivo=sesion-expirada`; 403 → alerta «No tiene permisos…» o bloque 403 si el rol no puede ver la vista; 422 → error junto a cada campo (`details[].campo`) y alerta del formulario; 404/409 → alerta con el mensaje y el código de la API; 5xx → alerta con el código.

**Pruebas de UI**: checklist en `FRONTEND/docs/pruebas-ui.md` (éxito, error, responsive) y capturas en `FRONTEND/docs/capturas/`.

## Trazabilidad

| Historia spec | HU | RF | Excel |
|---|---|---|---|
| 1 | HU-27 | RF-CAT-01, RF-CAT-02 | HU_28 |
| 2 | HU-28 | RF-CAT-03 | HU_26 |
| 3 | HU-29 | RF-CAT-04 | HU_27 |
| 4 | HU-30 | RF-CAT-05 | HU_29 |
| 5 | HU-31 | RF-CAT-06, RF-CAT-07 | HU_30 |
| 6 | HU-32 | RF-CAT-08 | HU_31 |
| 7 | HU-33 | RF-CAT-09 | HU_32 |

