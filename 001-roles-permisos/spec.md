# Feature Specification: Roles y permisos

**Feature Branch**: `001-roles-permisos`  
**Created**: 2026-11-21  
**Status**: Clarified — implementado (backend + frontend); pendiente verificación de integración con MySQL.  
**Proyecto**: Sistema de Gestión de Compras, Inventario y Ventas (Almacén El Hueco (Medellín)) · **SRS**: `SRS-Almacen_El_hueco-v2.0.md` §4.1 · **Historias**: HU-01 – HU-11  
**Input**: "Administra los roles y sus permisos para controlar el acceso a los procesos del aplicativo, con historial de cambios. Actores: Administrador."

> Spec generada a partir del SRS v2.0 y de las historias de usuario del proyecto. Respeta la estructura de `spec-template.md` de spec-kit; los encabezados van en español con su equivalente en inglés. Antes de `/speckit.plan`, ejecute `/speckit.clarify` si hay marcas `[NEEDS CLARIFICATION]`.

## Clarifications

### Session 2026-12-10

- Q: ¿Se administra el catálogo de permisos (crear o eliminar permisos) desde la aplicación? → A: No en v1. Los permisos se siembran por migración; la aplicación solo asocia (`POST /roles/:id/permisos`) y retira (`DELETE /roles/:id/permisos/:idPermiso`) permisos de un rol.
- Q: ¿Puede existir un rol sin permisos? → A: No. Crear un rol exige al menos un permiso y la UI impide dejarlo sin ninguno.
- Q: ¿Qué ocurre al eliminar un rol con usuarios asignados? → A: La API responde 409 y la UI muestra el motivo; primero se reasignan los usuarios.
- Q: ¿Cómo se cambia el estado de un rol? → A: La edición (`PUT`) admite solo nombre y descripción; el estado se cambia con `PATCH /roles/:id/estado`. No se inactivan los roles base ni los roles con usuarios activos (409).

## Escenarios de usuario y pruebas (User Scenarios & Testing) *(obligatorio)*

### Historia 1 — Crear un rol (Prioridad: P1) · HU-01

**Como** Administrador, **quiero** crear un rol con nombre, descripción y permisos asociados, **para** dar acceso a los usuarios a los módulos de la aplicación.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite dar acceso a los usuarios a los módulos de la aplicación.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `POST /api/v1/roles` y en la pantalla «Configuración › Roles › Nuevo rol», con los datos semilla, verificando los escenarios 1 a 3.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** que ingreso nombre «Bodeguero», descripción y al menos un permiso, **cuando** confirmo «¿Desea guardar el nuevo rol?», **entonces** el sistema crea el rol activo y muestra «Rol creado correctamente».
2. **Dado** un nombre de rol existente, **cuando** guardo, **entonces** el sistema responde «Ya existe un rol con ese nombre» (409).
3. **Dado** un campo obligatorio vacío, **cuando** guardo, **entonces** el sistema lo señala (422).

### Historia 2 — Editar un rol (Prioridad: P1) · HU-02

**Como** Administrador, **quiero** modificar el nombre y la descripción de un rol, **para** ajustar el acceso a los procesos.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite ajustar el acceso a los procesos.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `PUT /api/v1/roles/:id` y en la pantalla «Configuración › Roles › Editar», con los datos semilla, verificando los escenarios 1 a 3.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un rol sin usuarios, **cuando** cambio su nombre y descripción y confirmo, **entonces** se guarda, se registra en el historial y veo «Se ha editado el rol correctamente».
2. **Dado** un rol con usuarios asociados, **cuando** intento cambiar su nombre, **entonces** el sistema solo permite editar la descripción y lo explica.
3. **Dado** un usuario que no es Administrador, **cuando** intenta editar, **entonces** el sistema responde «Acceso denegado» (403).

### Historia 3 — Listar roles (Prioridad: P2) · HU-03

**Como** Administrador, **quiero** ver los roles registrados, **para** conocer los roles del sistema.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite conocer los roles del sistema.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/roles?page&limit` y en la pantalla «Configuración › Roles (listado)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** roles, **cuando** abro Roles, **entonces** veo nombre, descripción y estado, paginados de 10 en 10.
2. **Dado** que no hay roles, **cuando** abro la lista, **entonces** veo «No hay roles aún».

### Historia 4 — Buscar un rol (Prioridad: P2) · HU-04

**Como** Administrador, **quiero** buscar roles por nombre o palabras clave, **para** encontrarlos rápido.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite encontrarlos rápido.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/roles?q` y en la pantalla «Configuración › Roles (buscador)», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** el buscador, **cuando** escribo «vend», **entonces** veo una lista ordenada y paginada de los roles coincidentes, o «No se encontraron resultados».

### Historia 5 — Ver el detalle de un rol (Prioridad: P2) · HU-05

**Como** Administrador, **quiero** ver la información de un rol, **para** consultar sus datos específicos.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite consultar sus datos específicos.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/roles/:id` y en la pantalla «Configuración › Roles › Detalle», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un rol, **cuando** hago clic en su nombre o en «Ver detalle», **entonces** veo nombre, descripción, estado, fecha de creación, fecha de última modificación, usuario que lo creó y sus permisos.
2. **Dado** un usuario no autorizado, **cuando** intenta ver el detalle, **entonces** veo «Acceso denegado».

### Historia 6 — Cambiar el estado de un rol (Prioridad: P1) · HU-06

**Como** Administrador, **quiero** activar o inactivar un rol, **para** modificarlo cuando sea necesario.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite modificarlo cuando sea necesario.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `PATCH /api/v1/roles/:id/estado` y en la pantalla «Configuración › Roles (interruptor)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un rol activo sin usuarios activos, **cuando** lo inactivo y confirmo, **entonces** su etiqueta cambia a Inactivo (gris) y no se ofrece al crear usuarios.
2. **Dado** un usuario sin permisos, **cuando** intenta cambiar el estado, **entonces** veo «Acceso denegado».

### Historia 7 — Eliminar un rol (Prioridad: P2) · HU-07

**Como** Administrador, **quiero** eliminar un rol que no se usa, **para** evitar permisos innecesarios.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite evitar permisos innecesarios.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `DELETE /api/v1/roles/:id` y en la pantalla «Configuración › Roles (acción Eliminar)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un rol sin usuarios, **cuando** lo elimino y confirmo, **entonces** se elimina y veo «Se ha eliminado correctamente el rol».
2. **Dado** un rol con usuarios asociados, **cuando** intento eliminarlo, **entonces** el sistema lo impide e informa la causa (409).

### Historia 8 — Asociar permisos a un rol (Prioridad: P1) · HU-08

**Como** Administrador, **quiero** ver los permisos disponibles y asignar uno o varios a un rol, **para** gestionar los accesos de los usuarios.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite gestionar los accesos de los usuarios.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/permisos`, `POST /api/v1/roles/:id/permisos` y en la pantalla «Configuración › Roles › Permisos», con los datos semilla, verificando los escenarios 1 a 3.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un rol, **cuando** abro Permisos, **entonces** veo los permisos disponibles y selecciono uno o varios para asociarlos.
2. **Dado** la asociación guardada, **cuando** reviso el rol, **entonces** sus usuarios tienen los nuevos accesos.
3. **Dado** un permiso nuevo con un nombre con caracteres especiales (p. ej. «ver ventas!»), **cuando** lo creo, **entonces** el sistema lo rechaza (solo letras, números, _ y -).

### Historia 9 — Listar los permisos de un rol (Prioridad: P2) · HU-09

**Como** Administrador, **quiero** ver los permisos de un rol con su descripción y estado, **para** ajustarlos según las políticas de seguridad.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite ajustarlos según las políticas de seguridad.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/roles/:id/permisos` y en la pantalla «Configuración › Roles › Permisos», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un rol, **cuando** abro sus permisos, **entonces** veo nombre, descripción y estado de cada uno, paginados si son más de 10.
2. **Dado** un cambio de permisos, **cuando** ocurre, **entonces** la lista se actualiza sin recargar y el cambio queda en el historial.

### Historia 10 — Buscar los permisos de un rol (Prioridad: P3) · HU-10

**Como** Administrador, **quiero** buscar permisos asociados a un rol por id o nombre, **para** verificar qué accesos tiene.

**Por qué esta prioridad (Why this priority)**: Prioridad Baja en el backlog del proyecto. Aporta valor porque permite verificar qué accesos tiene.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/roles/:id/permisos?q` y en la pantalla «Configuración › Roles › Permisos (buscador)», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** los permisos de un rol, **cuando** busco «ventas», **entonces** veo los coincidentes o «No se encontraron resultados».

### Historia 11 — Remover un permiso de un rol (Prioridad: P2) · HU-11

**Como** Administrador, **quiero** retirar un permiso asociado a un rol, **para** restringir el acceso a funciones del sistema.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite restringir el acceso a funciones del sistema.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `DELETE /api/v1/roles/:id/permisos/:idPermiso` y en la pantalla «Configuración › Roles › Permisos (Retirar)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un permiso seleccionado, **cuando** lo retiro y confirmo, **entonces** se desasocia y la lista se actualiza sin recargar.
2. **Dado** que es el último permiso del rol, **cuando** intento retirarlo, **entonces** el sistema lo impide.

### Casos límite (Edge Cases)

- Se retira un permiso a un rol con usuarios conectados: la lista se actualiza sin recargar y la siguiente petición de esos usuarios responde 403.
- Nombre de permiso con espacios o tildes: se rechaza.

## Requerimientos (Requirements) *(obligatorio)*

### Requerimientos funcionales (Functional Requirements)

- **FR-001**: El sistema DEBE crear roles con nombre único, descripción y permisos asociados, todos obligatorios, en estado activo por defecto y previa confirmación. *(RF-ROL-01 · HU-01)*
- **FR-002**: El sistema DEBE rechazar nombres de rol duplicados. *(RF-ROL-02 · HU-01)*
- **FR-003**: El sistema DEBE permitir solo al Administrador editar nombre y descripción de un rol, con confirmación y mensaje de resultado. *(RF-ROL-03 · HU-02)*
- **FR-004**: El sistema DEBE impedir cambiar el nombre de un rol con dependencias asociadas. *(RF-ROL-04 · HU-02)*
- **FR-005**: El sistema DEBE guardar en el historial quién y cuándo modificó el rol. *(RF-ROL-05 · HU-02)*
- **FR-006**: El sistema DEBE listar nombre, descripción y estado de los roles con paginación, solo para el Administrador, e informar cuando no haya roles. *(RF-ROL-06 · HU-03)*
- **FR-007**: El sistema DEBE buscar roles por nombre o palabras clave de la descripción, mostrando resultados ordenados y paginados o un mensaje si no hay. *(RF-ROL-07 · HU-04)*
- **FR-008**: El sistema DEBE mostrar el detalle del rol con nombre, descripción, estado, fechas de creación y modificación, usuario creador y permisos, solo a usuarios autorizados. *(RF-ROL-08 · HU-05)*
- **FR-009**: El sistema DEBE cambiar el estado de un rol entre activo e inactivo mostrando el estado con etiqueta y color, solo para usuarios con permiso. *(RF-ROL-09 · HU-06)*
- **FR-010**: El sistema DEBE impedir inactivar roles con usuarios activos o roles base. *(RF-ROL-10 · HU-06)*
- **FR-011**: El sistema DEBE eliminar roles sin usuarios asociados, con confirmación y mensaje de resultado, habilitando la acción solo al Administrador. *(RF-ROL-11 · HU-07)*
- **FR-012**: El sistema DEBE asociar uno o varios permisos disponibles a un rol. *(RF-ROL-12 · HU-08)*
- **FR-013**: El sistema DEBE validar que los nombres de permisos solo usen letras, números, guion bajo y guion medio. *(RF-ROL-13 · HU-08)*
- **FR-014**: El sistema DEBE listar los permisos de un rol con nombre, descripción y estado, paginados cuando superen 10, solo para administradores autenticados. *(RF-ROL-14 · HU-09)*
- **FR-015**: El sistema DEBE reflejar de inmediato los cambios de permisos y registrarlos en el historial. *(RF-ROL-15 · HU-09)*
- **FR-016**: El sistema DEBE buscar los permisos de un rol por id o nombre, solo para administradores, informando cuando no haya resultados. *(RF-ROL-16 · HU-10)*
- **FR-017**: El sistema DEBE retirar permisos seleccionados de un rol con confirmación, actualizando la lista en tiempo real y manteniendo al menos uno. *(RF-ROL-17 · HU-11)*

### Requerimientos no funcionales aplicables

Aplican todos los principios de `constitution.md` y los RNF transversales del SRS §5. En particular:

- **RNF-SEG-04**: Cada operación debe verificar en el servidor el permiso del rol y responder 403 con «Acceso denegado» cuando no lo tenga.
- **RNF-SEG-07**: El sistema debe registrar en un historial de cambios (usuario, fecha y hora, acción, valores anterior y nuevo) las modificaciones de roles, permisos, categorías, productos (incluidos precios), créditos y las eliminaciones y anulaciones.

### Entidades clave (Key Entities)

- **Rol**: Perfil de acceso. Atributos: id_rol, nombre_rol, descripcion, estado, created_at, updated_at, id_usuario_creador.
- **Permiso**: Permiso del catálogo. Atributos: id_permiso, nombre, descripcion, estado.
- **RolPermiso**: Permisos del rol. Atributos: id_rol, id_permiso, PK compuesta.

## Criterios de éxito (Success Criteria) *(obligatorio)*

### Resultados medibles (Measurable Outcomes)

- **SC-001**: El Administrador configura un rol y sus permisos en menos de 2 minutos.
- **SC-002**: El 100 % de los cambios de roles y permisos queda en el historial.

## Supuestos (Assumptions)

- La autenticación JWT y la autorización por permisos están disponibles (spec de acceso); mientras no lo estén, los endpoints se prueban con un usuario semilla.

## Insumos para `/speckit.plan` (no normativo)

Detalle orientativo para el plan técnico. No reemplaza las decisiones del plan, pero cualquier desviación debe quedar justificada en `plan.md`.

**API REST sugerida** (base `/api/v1`, sobre `{ ok, data, meta, error }`):

| Método | Ruta | Propósito | HU |
|---|---|---|---|
| POST | `/api/v1/roles` | Crear un rol | HU-01 |
| PUT | `/api/v1/roles/:id` | Editar un rol | HU-02 |
| GET | `/api/v1/roles?page&limit` | Listar roles | HU-03 |
| GET | `/api/v1/roles?q` | Buscar un rol | HU-04 |
| GET | `/api/v1/roles/:id` | Ver el detalle de un rol | HU-05 |
| PATCH | `/api/v1/roles/:id/estado` | Cambiar el estado de un rol | HU-06 |
| DELETE | `/api/v1/roles/:id` | Eliminar un rol | HU-07 |
| GET | `/api/v1/permisos` | Asociar permisos a un rol | HU-08 |
| POST | `/api/v1/roles/:id/permisos` | Registrar (permisos) | HU-08 |
| GET | `/api/v1/roles/:id/permisos` | Listar los permisos de un rol | HU-09 |
| GET | `/api/v1/roles/:id/permisos?q` | Buscar los permisos de un rol | HU-10 |
| DELETE | `/api/v1/roles/:id/permisos/:idPermiso` | Remover un permiso de un rol | HU-11 |

**Pantallas (frontend vanilla):**

- Configuración › Roles › Nuevo rol — HU-01
- Configuración › Roles › Editar — HU-02
- Configuración › Roles (listado) — HU-03
- Configuración › Roles (buscador) — HU-04
- Configuración › Roles › Detalle — HU-05
- Configuración › Roles (interruptor) — HU-06
- Configuración › Roles (acción Eliminar) — HU-07
- Configuración › Roles › Permisos — HU-08, HU-09
- Configuración › Roles › Permisos (buscador) — HU-10
- Configuración › Roles › Permisos (Retirar) — HU-11

**Modelo de datos (lógico):**

*Rol*

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_rol | INT | PK |
| nombre_rol | VARCHAR(40) | obligatorio, único |
| descripcion | VARCHAR(150) | obligatorio |
| estado | ENUM('activo','inactivo') | por defecto 'activo' |
| created_at | DATETIME |  |
| updated_at | DATETIME |  |
| id_usuario_creador | INT | FK |

*Permiso*

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_permiso | INT | PK |
| nombre | VARCHAR(60) | único, solo letras, números, guion bajo y guion medio (p. ej. productos_crear) |
| descripcion | VARCHAR(150) |  |
| estado | ENUM('activo','inactivo') |  |

*RolPermiso*

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_rol | INT | FK |
| id_permiso | INT | FK |
| PK compuesta |  |  |

**Reglas de negocio:**

- **RN-01**: El sistema arranca con los roles base Administrador, Vendedor y Cliente; los roles se crean en estado activo.
- **RN-02**: Un rol tiene uno o varios permisos; no se elimina un rol con usuarios asociados; el nombre de rol no se edita si el rol tiene dependencias.

**Validaciones de campos por historia:**

- HU-01: nombre_rol (3–40, único); descripcion (5–150); permisos (≥1)

## Pantallas (UI) — Frontend *(Atomic Design, vanilla)*

| Vista | Archivo | Roles |
|-------|---------|-------|
| Roles y permisos | `FRONTEND/src/pages/roles/roles.html` | Administrador |

**Endpoints consumidos** (solo desde `FRONTEND/src/services/*.js`): `GET /roles`, `POST /roles`, `PUT /roles/:id`, `DELETE /roles/:id`, `GET /permisos`, `GET /roles/:id/permisos`, `POST /roles/:id/permisos`, `DELETE /roles/:id/permisos/:idPermiso`.

**Componentes**: tabla-datos, barra-filtros, formulario-entidad (diálogo «Nuevo rol» con casillas de permisos clonadas de `<template id="plantilla-permiso">`), dialogo (confirmación).

**Interacciones**:
- Buscar por nombre o descripción.
- Crear un rol con al menos un permiso; editar nombre y descripción.
- Diálogo «Permisos»: marca los permisos actuales; al guardar se asocian los nuevos y se retiran los desmarcados.
- Eliminar con confirmación.

**Estados de pantalla**: cargando (bloque `data-estado="cargando"`), vacío, error (mensaje y código de la API) y datos; paginación con `meta.page/limit/total`.

**Errores**: 401 → cierre de sesión y redirección a `login.html?motivo=sesion-expirada`; 403 → alerta «No tiene permisos…» o bloque 403 si el rol no puede ver la vista; 422 → error junto a cada campo (`details[].campo`) y alerta del formulario; 404/409 → alerta con el mensaje y el código de la API; 5xx → alerta con el código.

**Pruebas de UI**: checklist en `FRONTEND/docs/pruebas-ui.md` (éxito, error, responsive) y capturas en `FRONTEND/docs/capturas/`.

## Trazabilidad

| Historia spec | HU | RF | Excel |
|---|---|---|---|
| 1 | HU-01 | RF-ROL-01, RF-ROL-02 | HU_08 |
| 2 | HU-02 | RF-ROL-03, RF-ROL-04, RF-ROL-05 | HU_09 |
| 3 | HU-03 | RF-ROL-06 | HU_06 |
| 4 | HU-04 | RF-ROL-07 | HU_07 |
| 5 | HU-05 | RF-ROL-08 | HU_11 |
| 6 | HU-06 | RF-ROL-09, RF-ROL-10 | HU_12 |
| 7 | HU-07 | RF-ROL-11 | HU_10 |
| 8 | HU-08 | RF-ROL-12, RF-ROL-13 | HU_02 |
| 9 | HU-09 | RF-ROL-14, RF-ROL-15 | HU_01 |
| 10 | HU-10 | RF-ROL-16 | HU_05 |
| 11 | HU-11 | RF-ROL-17 | HU_03 |

