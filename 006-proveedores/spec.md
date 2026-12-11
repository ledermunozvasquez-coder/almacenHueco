# Feature Specification: Proveedores

**Feature Branch**: `006-proveedores`  
**Created**: 2026-11-21  
**Status**: Clarified — implementado (backend + frontend); pendiente verificación de integración con MySQL.  
**Proyecto**: Sistema de Gestión de Compras, Inventario y Ventas (Almacén El Hueco (Medellín)) · **SRS**: `SRS-Almacen_El_hueco-v2.0.md` §4.6 · **Historias**: HU-45 – HU-51  
**Input**: "Organiza la información de los proveedores de ropa (empresa, régimen, contacto) para gestionar las compras. Actores: Administrador, Vendedor."

> Spec generada a partir del SRS v2.0 y de las historias de usuario del proyecto. Respeta la estructura de `spec-template.md` de spec-kit; los encabezados van en español con su equivalente en inglés. Antes de `/speckit.plan`, ejecute `/speckit.clarify` si hay marcas `[NEEDS CLARIFICATION]`.

## Clarifications

### Session 2026-12-10

- Q: ¿Se puede cambiar el NIT de un proveedor con compras? → A: No: 409 `NIT_PROVEEDOR_CON_COMPRAS`. Un NIT repetido responde 409 `NIT_DUPLICADO`.
- Q: ¿Se puede editar un proveedor inactivo? → A: No: 409 `PROVEEDOR_INACTIVO`; primero se reactiva.
- Q: ¿Qué puede hacer el Vendedor? → A: Solo consultar y buscar. Crear, editar, cambiar estado y eliminar son del Administrador.

## Escenarios de usuario y pruebas (User Scenarios & Testing) *(obligatorio)*

### Historia 1 — Crear un proveedor (Prioridad: P1) · HU-45

**Como** Administrador, **quiero** registrar un proveedor con NIT, razón social, ciudad, contacto y datos de comunicación, **para** gestionar sus productos y compras.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite gestionar sus productos y compras.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `POST /api/v1/proveedores` y en la pantalla «Proveedores › Nuevo proveedor», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** todos los campos obligatorios válidos, **cuando** guardo, **entonces** veo «Se ha agregado correctamente el proveedor».
2. **Dado** un NIT o documento de contacto ya registrado o un correo inválido, **cuando** guardo, **entonces** veo «No se ha podido agregar el proveedor» con el detalle.

### Historia 2 — Listar proveedores (Prioridad: P1) · HU-46

**Como** Administrador o Vendedor, **quiero** ver los proveedores activos, **para** tomar decisiones de aprovisionamiento.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite tomar decisiones de aprovisionamiento.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/proveedores?page&limit&estado` y en la pantalla «Proveedores (listado)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** proveedores, **cuando** abro Proveedores, **entonces** veo NIT, razón social, correo, teléfono, ciudad, régimen y estado de los activos, paginados.
2. **Dado** que no hay proveedores, **cuando** abro la lista, **entonces** veo «No hay proveedores aún»; el Administrador puede incluir inactivos con un filtro.

### Historia 3 — Buscar proveedores (Prioridad: P2) · HU-47

**Como** Administrador o Vendedor, **quiero** buscar proveedores por NIT, razón social, teléfono, ubicación o correo, **para** hacerles seguimiento.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite hacerles seguimiento.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/proveedores?q` y en la pantalla «Proveedores (buscador)», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** el buscador, **cuando** escribo parte de la razón social en minúsculas, **entonces** veo los coincidentes en menos de 3 segundos, o «No se encontraron resultados».

### Historia 4 — Ver el detalle de un proveedor (Prioridad: P2) · HU-48

**Como** Administrador o Vendedor, **quiero** ver toda la información de un proveedor, **para** asegurarme de que sea precisa.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite asegurarme de que sea precisa.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/proveedores/:id` y en la pantalla «Proveedores › Detalle», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un proveedor, **cuando** abro su detalle, **entonces** veo NIT, razón social, contacto con documento, ubicación, dirección, correo, teléfono, estado y sus últimas compras.

### Historia 5 — Modificar un proveedor (Prioridad: P2) · HU-49

**Como** Administrador, **quiero** actualizar los datos de un proveedor, **para** mantener su información correcta.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite mantener su información correcta.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `PUT /api/v1/proveedores/:id` y en la pantalla «Proveedores › Editar», con los datos semilla, verificando los escenarios 1 a 3.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un proveedor activo, **cuando** cambio su teléfono y guardo, **entonces** veo «Se ha modificado correctamente el proveedor».
2. **Dado** un proveedor con compras, **cuando** intento cambiar su NIT o razón social, **entonces** el sistema lo impide.
3. **Dado** un proveedor inactivo, **cuando** intento modificarlo, **entonces** el sistema lo impide.

### Historia 6 — Cambiar el estado de un proveedor (Prioridad: P2) · HU-50

**Como** Administrador, **quiero** activar o inactivar un proveedor, **para** gestionar su disponibilidad.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite gestionar su disponibilidad.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `PATCH /api/v1/proveedores/:id/estado` y en la pantalla «Proveedores (Cambiar estado)», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un proveedor activo, **cuando** lo inactivo y confirmo, **entonces** deja de ofrecerse en las compras nuevas.

### Historia 7 — Eliminar un proveedor (Prioridad: P3) · HU-51

**Como** Administrador, **quiero** eliminar un proveedor sin compras, **para** mantener solo los proveedores reales.

**Por qué esta prioridad (Why this priority)**: Prioridad Baja en el backlog del proyecto. Aporta valor porque permite mantener solo los proveedores reales.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `DELETE /api/v1/proveedores/:id` y en la pantalla «Proveedores (Eliminar)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un proveedor sin compras, **cuando** lo elimino y confirmo, **entonces** veo «Se ha eliminado correctamente el proveedor».
2. **Dado** un proveedor con compras, **cuando** intento eliminarlo, **entonces** el sistema lo impide (409).

### Casos límite (Edge Cases)

- Proveedor inactivo con compras pendientes de recibir: se advierte al inactivarlo.

## Requerimientos (Requirements) *(obligatorio)*

### Requerimientos funcionales (Functional Requirements)

- **FR-001**: El sistema DEBE registrar proveedores con NIT único, razón social, régimen, ciudad, ubicación, dirección, contacto (nombre, apellido, documento único), correo válido, teléfono y estado. *(RF-PRO-01 · HU-45)*
- **FR-002**: El sistema DEBE listar los proveedores activos con NIT, razón social, correo, teléfono, ciudad, régimen y estado, paginados, permitiendo al Administrador ver inactivos. *(RF-PRO-02 · HU-46)*
- **FR-003**: El sistema DEBE buscar proveedores por NIT, razón social, teléfono, ubicación y correo sin distinguir mayúsculas. *(RF-PRO-03 · HU-47)*
- **FR-004**: El sistema DEBE mostrar el detalle del proveedor con todos sus datos y sus últimas compras. *(RF-PRO-04 · HU-48)*
- **FR-005**: El sistema DEBE modificar proveedores activos, impidiendo cambiar NIT y razón social si tienen compras. *(RF-PRO-05 · HU-49)*
- **FR-006**: El sistema DEBE cambiar el estado del proveedor entre activo e inactivo, con confirmación. *(RF-PRO-06 · HU-50)*
- **FR-007**: El sistema DEBE eliminar, solo por el Administrador y con confirmación, proveedores sin compras asociadas. *(RF-PRO-07 · HU-51)*

### Requerimientos no funcionales aplicables

Aplican todos los principios de `constitution.md` y los RNF transversales del SRS §5.

### Entidades clave (Key Entities)

- **Proveedor**: Proveedor de mercancía. Atributos: id_proveedor, nit, razon_social, regimen, ciudad, ubicacion, direccion, nombre_contacto, apellido_contacto, tipo_documento_contacto, documento_contacto, correo, telefono, categoria_productos, estado.

## Criterios de éxito (Success Criteria) *(obligatorio)*

### Resultados medibles (Measurable Outcomes)

- **SC-001**: La búsqueda de proveedores responde en menos de 3 segundos.
- **SC-002**: El 0 % de las compras nuevas usa proveedores inactivos.

## Supuestos (Assumptions)

- Se implementa después de (o junto con) las specs: 001-roles-permisos.
- La autenticación JWT y la autorización por permisos están disponibles (spec de acceso); mientras no lo estén, los endpoints se prueban con un usuario semilla.

## Insumos para `/speckit.plan` (no normativo)

Detalle orientativo para el plan técnico. No reemplaza las decisiones del plan, pero cualquier desviación debe quedar justificada en `plan.md`.

**API REST sugerida** (base `/api/v1`, sobre `{ ok, data, meta, error }`):

| Método | Ruta | Propósito | HU |
|---|---|---|---|
| POST | `/api/v1/proveedores` | Crear un proveedor | HU-45 |
| GET | `/api/v1/proveedores?page&limit&estado` | Listar proveedores | HU-46 |
| GET | `/api/v1/proveedores?q` | Buscar proveedores | HU-47 |
| GET | `/api/v1/proveedores/:id` | Ver el detalle de un proveedor | HU-48 |
| PUT | `/api/v1/proveedores/:id` | Modificar un proveedor | HU-49 |
| PATCH | `/api/v1/proveedores/:id/estado` | Cambiar el estado de un proveedor | HU-50 |
| DELETE | `/api/v1/proveedores/:id` | Eliminar un proveedor | HU-51 |

**Pantallas (frontend vanilla):**

- Proveedores › Nuevo proveedor — HU-45
- Proveedores (listado) — HU-46
- Proveedores (buscador) — HU-47
- Proveedores › Detalle — HU-48
- Proveedores › Editar — HU-49
- Proveedores (Cambiar estado) — HU-50
- Proveedores (Eliminar) — HU-51

**Modelo de datos (lógico):**

*Proveedor*

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_proveedor | INT | PK |
| nit | VARCHAR(15) | único |
| razon_social | VARCHAR(100) | obligatorio |
| regimen | ENUM('responsable_iva','no_responsable_iva') |  |
| ciudad | VARCHAR(60) |  |
| ubicacion | VARCHAR(100) |  |
| direccion | VARCHAR(120) |  |
| nombre_contacto | VARCHAR(50) |  |
| apellido_contacto | VARCHAR(50) |  |
| tipo_documento_contacto | ENUM('CC','CE') |  |
| documento_contacto | VARCHAR(15) | único |
| correo | VARCHAR(100) | válido |
| telefono | VARCHAR(10) |  |
| categoria_productos | VARCHAR(60) |  |
| estado | ENUM('activo','inactivo') |  |

**Reglas de negocio:**

- **RN-09**: NIT y documento del contacto únicos; NIT y razón social no se modifican si el proveedor tiene compras; solo se modifica un proveedor activo.
- **RN-10**: No se elimina un proveedor con compras asociadas.

## Pantallas (UI) — Frontend *(Atomic Design, vanilla)*

| Vista | Archivo | Roles |
|-------|---------|-------|
| Proveedores | `FRONTEND/src/pages/proveedores/proveedores.html` | Administrador (escritura), Vendedor (lectura) |

**Endpoints consumidos** (solo desde `FRONTEND/src/services/*.js`): `GET /proveedores`, `POST /proveedores`, `PUT /proveedores/:id`, `PATCH /proveedores/:id/estado`, `DELETE /proveedores/:id`.

**Componentes**: tabla-datos, barra-filtros, formulario-entidad, dialogo.

**Interacciones**:
- Buscar por NIT, razón social o ciudad y filtrar por estado.
- Crear y editar con todos los atributos (régimen, contacto, ubicación).
- Los botones de escritura solo aparecen al Administrador.

**Estados de pantalla**: cargando (bloque `data-estado="cargando"`), vacío, error (mensaje y código de la API) y datos; paginación con `meta.page/limit/total`.

**Errores**: 401 → cierre de sesión y redirección a `login.html?motivo=sesion-expirada`; 403 → alerta «No tiene permisos…» o bloque 403 si el rol no puede ver la vista; 422 → error junto a cada campo (`details[].campo`) y alerta del formulario; 404/409 → alerta con el mensaje y el código de la API; 5xx → alerta con el código.

**Pruebas de UI**: checklist en `FRONTEND/docs/pruebas-ui.md` (éxito, error, responsive) y capturas en `FRONTEND/docs/capturas/`.

## Trazabilidad

| Historia spec | HU | RF | Excel |
|---|---|---|---|
| 1 | HU-45 | RF-PRO-01 | HU_49 |
| 2 | HU-46 | RF-PRO-02 | HU_47, HU_54 |
| 3 | HU-47 | RF-PRO-03 | HU_48, HU_55 |
| 4 | HU-48 | RF-PRO-04 | HU_52, HU_56 |
| 5 | HU-49 | RF-PRO-05 | HU_50 |
| 6 | HU-50 | RF-PRO-06 | HU_53 |
| 7 | HU-51 | RF-PRO-07 | HU_51 |

