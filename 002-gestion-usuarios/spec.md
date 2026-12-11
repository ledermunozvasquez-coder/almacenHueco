# Feature Specification: Gestión de usuarios

**Feature Branch**: `002-gestion-usuarios`  
**Created**: 2026-11-21  
**Status**: Clarified — implementado (backend + frontend); pendiente verificación de integración con MySQL.  
**Proyecto**: Sistema de Gestión de Compras, Inventario y Ventas (Almacén El Hueco (Medellín)) · **SRS**: `SRS-Almacen_El_hueco-v2.0.md` §4.2 · **Historias**: HU-12 – HU-21  
**Input**: "Administra las cuentas de la dueña, los vendedores y los clientes registrados, y permite a cada usuario mantener sus datos personales. Actores: Administrador, Vendedor."

> Spec generada a partir del SRS v2.0 y de las historias de usuario del proyecto. Respeta la estructura de `spec-template.md` de spec-kit; los encabezados van en español con su equivalente en inglés. Antes de `/speckit.plan`, ejecute `/speckit.clarify` si hay marcas `[NEEDS CLARIFICATION]`.

## Clarifications

### Session 2026-12-10

- Q: ¿Cuándo se permite eliminar un usuario? → A: Solo si no tiene ventas, compras, pedidos, movimientos de inventario ni historial; si los tiene, 409 `USUARIO_CON_OPERACIONES` y se inactiva en su lugar. Nadie puede eliminarse a sí mismo (409 `AUTOELIMINACION_NO_PERMITIDA`). La migración 012 añade `Compras.Usuario_id` para esa verificación.
- Q: ¿El perfil propio (`/usuarios/me`) puede cambiar rol o estado? → A: No: solo datos personales, correo, celular, dirección y contraseña.
- Q: ¿Se expone el dato `ubicacion`? → A: No en v1; se declara en `meta.campos_no_disponibles`.

## Escenarios de usuario y pruebas (User Scenarios & Testing) *(obligatorio)*

### Historia 1 — Crear usuarios (Prioridad: P1) · HU-12

**Como** Administrador, **quiero** crear usuarios con nombre, apellido, documento, correo, rol y contraseña, **para** otorgarles acceso.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite otorgarles acceso.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `POST /api/v1/usuarios` y en la pantalla «Configuración › Usuarios › Nuevo usuario», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** todos los campos válidos, **cuando** guardo, **entonces** veo «Usuario creado correctamente».
2. **Dado** un correo inválido o ya registrado o un campo vacío, **cuando** guardo, **entonces** veo «No se ha podido crear el usuario» con el detalle del campo (409/422).

### Historia 2 — Listar usuarios (Prioridad: P1) · HU-13

**Como** Administrador, **quiero** ver todos los usuarios con sus datos básicos, **para** administrarlos.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite administrarlos.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/usuarios?page&limit&rol&estado` y en la pantalla «Configuración › Usuarios (listado)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** usuarios, **cuando** abro Usuarios, **entonces** veo nombre, correo, rol y estado, paginados si superan 10, con filtros por rol y estado.
2. **Dado** que no hay usuarios, **cuando** abro la lista, **entonces** veo «No hay usuarios aún».

### Historia 3 — Buscar usuarios (Prioridad: P2) · HU-14

**Como** Administrador, **quiero** buscar usuarios por documento, nombre o palabras clave, **para** garantizar la calidad de sus datos.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite garantizar la calidad de sus datos.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/usuarios?q` y en la pantalla «Configuración › Usuarios (buscador)», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** el buscador, **cuando** escribo «MARÍA» o «maría», **entonces** veo los mismos resultados; si no hay, veo «No se encontraron resultados».

### Historia 4 — Ver el detalle de un usuario (Prioridad: P2) · HU-15

**Como** Administrador, **quiero** ver los datos de un usuario, **para** revisar su información.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite revisar su información.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/usuarios/:id` y en la pantalla «Configuración › Usuarios › Detalle», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un usuario, **cuando** abro su detalle, **entonces** veo nombre, apellido, tipo y número de documento, ubicación, correo, celular, dirección, rol y estado, con la contraseña oculta.

### Historia 5 — Editar un usuario (Prioridad: P2) · HU-16

**Como** Administrador, **quiero** editar cualquier dato de un usuario, **para** actualizar su información.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite actualizar su información.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `PUT /api/v1/usuarios/:id` y en la pantalla «Configuración › Usuarios › Editar», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un usuario, **cuando** cambio su teléfono y rol y guardo, **entonces** veo «Usuario modificado correctamente».
2. **Dado** un campo obligatorio vacío, **cuando** guardo, **entonces** veo «No se ha podido modificar el usuario» con el detalle (422).

### Historia 6 — Cambiar el estado de un usuario (Prioridad: P1) · HU-17

**Como** Administrador, **quiero** activar o inactivar un usuario, **para** garantizar la seguridad del sistema.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite garantizar la seguridad del sistema.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `PATCH /api/v1/usuarios/:id/estado` y en la pantalla «Configuración › Usuarios (Cambiar estado)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un usuario, **cuando** cambio su estado y confirmo, **entonces** veo «Estado del usuario actualizado correctamente».
2. **Dado** un Vendedor, **cuando** intenta cambiar estados, **entonces** el sistema responde 403.

### Historia 7 — Eliminar un usuario (Prioridad: P3) · HU-18

**Como** Administrador, **quiero** eliminar un usuario sin dependencias, **para** gestionar el acceso al aplicativo.

**Por qué esta prioridad (Why this priority)**: Prioridad Baja en el backlog del proyecto. Aporta valor porque permite gestionar el acceso al aplicativo.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `DELETE /api/v1/usuarios/:id` y en la pantalla «Configuración › Usuarios (Eliminar)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un usuario sin ventas, pedidos ni compras registrados, **cuando** confirmo «¿Está seguro de eliminar este usuario?», **entonces** se elimina y veo el mensaje de éxito.
2. **Dado** un usuario con dependencias o el único Administrador, **cuando** intento eliminarlo, **entonces** el sistema lo impide (409).

### Historia 8 — Ver mi información (Prioridad: P2) · HU-19

**Como** Vendedor, **quiero** ver el detalle completo de mi información, **para** mantener mis datos actualizados.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite mantener mis datos actualizados.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/usuarios/me` y en la pantalla «Mi perfil», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** que inicié sesión, **cuando** abro Mi perfil, **entonces** veo nombre, apellido, tipo y número de documento, ubicación, correo, celular, dirección y rol, ordenados y legibles, con la contraseña enmascarada.

### Historia 9 — Editar mi información (Prioridad: P2) · HU-20

**Como** Vendedor, **quiero** editar mis datos personales, **para** que sean válidos.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite que sean válidos.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `PUT /api/v1/usuarios/me` y en la pantalla «Mi perfil › Editar», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** Mi perfil, **cuando** cambio nombre, apellido, correo, celular, dirección o contraseña y guardo, **entonces** veo «El usuario ha sido modificado correctamente».
2. **Dado** que intento cambiar tipo de documento, documento, ubicación o rol, **cuando** guardo, **entonces** el sistema no lo permite.

### Historia 10 — Generar el reporte de usuarios (Prioridad: P3) · HU-21

**Como** Administrador, **quiero** generar un reporte de usuarios por rol y estado, **para** revisar las cuentas.

**Por qué esta prioridad (Why this priority)**: Prioridad Baja en el backlog del proyecto. Aporta valor porque permite revisar las cuentas.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/reportes/usuarios?rol&estado&formato` y en la pantalla «Configuración › Usuarios › Reporte», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** usuarios, **cuando** genero el reporte por rol y estado, **entonces** descargo un PDF o Excel con la lista y los totales.

### Casos límite (Edge Cases)

- El vendedor intenta cambiar su documento o rol desde su perfil: la API lo rechaza (403).

## Requerimientos (Requirements) *(obligatorio)*

### Requerimientos funcionales (Functional Requirements)

- **FR-001**: El sistema DEBE crear usuarios con nombre, apellido, tipo y número de documento, correo único y válido, rol y contraseña, todos obligatorios. *(RF-USR-01 · HU-12)*
- **FR-002**: El sistema DEBE mostrar los mensajes de resultado definidos. *(RF-USR-02 · HU-12)*
- **FR-003**: El sistema DEBE listar los usuarios con nombre, correo, rol y estado, paginados y filtrables por rol y estado. *(RF-USR-03 · HU-13)*
- **FR-004**: El sistema DEBE buscar usuarios por documento, nombre o palabras clave sin distinguir mayúsculas. *(RF-USR-04 · HU-14)*
- **FR-005**: El sistema DEBE mostrar el detalle del usuario sin exponer la contraseña. *(RF-USR-05 · HU-15)*
- **FR-006**: El sistema DEBE permitir al Administrador editar todos los datos de un usuario validando nombre, correo, teléfono, rol y estado. *(RF-USR-06 · HU-16)*
- **FR-007**: El sistema DEBE permitir solo al Administrador cambiar el estado de usuarios entre activo e inactivo, con el mensaje de éxito definido. *(RF-USR-07 · HU-17)*
- **FR-008**: El sistema DEBE eliminar usuarios sin dependencias, con la confirmación definida, solo por el Administrador. *(RF-USR-08 · HU-18)*
- **FR-009**: El sistema DEBE impedir eliminar al único Administrador. *(RF-USR-09 · HU-18)*
- **FR-010**: El sistema DEBE mostrar al usuario su información completa con la contraseña enmascarada. *(RF-USR-10 · HU-19)*
- **FR-011**: El sistema DEBE permitir al usuario editar nombre, apellido, correo, celular, dirección y contraseña, e impedir modificar documento, ubicación y rol. *(RF-USR-11 · HU-20)*
- **FR-012**: El sistema DEBE generar el reporte de usuarios por rol y estado con totales, exportable a PDF y Excel. *(RF-USR-12 · HU-21)*

### Requerimientos no funcionales aplicables

Aplican todos los principios de `constitution.md` y los RNF transversales del SRS §5. En particular:

- **RNF-SEG-02**: Las contraseñas deben almacenarse con bcrypt (costo 10 o mayor), mostrarse siempre enmascaradas y nunca devolverse en respuestas.

### Entidades clave (Key Entities)

- **Usuario**: Cuenta de acceso. Atributos: id_usuario, nombre, apellido, tipo_documento, documento, ubicacion, correo, celular, direccion, id_rol, contrasena_hash, estado.

## Criterios de éxito (Success Criteria) *(obligatorio)*

### Resultados medibles (Measurable Outcomes)

- **SC-001**: El 100 % de los usuarios inactivos es rechazado al iniciar sesión.
- **SC-002**: La búsqueda de usuarios responde en menos de 1 segundo.

## Supuestos (Assumptions)

- Se implementa después de (o junto con) las specs: 001-roles-permisos.
- La autenticación JWT y la autorización por permisos están disponibles (spec de acceso); mientras no lo estén, los endpoints se prueban con un usuario semilla.

## Insumos para `/speckit.plan` (no normativo)

Detalle orientativo para el plan técnico. No reemplaza las decisiones del plan, pero cualquier desviación debe quedar justificada en `plan.md`.

**API REST sugerida** (base `/api/v1`, sobre `{ ok, data, meta, error }`):

| Método | Ruta | Propósito | HU |
|---|---|---|---|
| POST | `/api/v1/usuarios` | Crear usuarios | HU-12 |
| GET | `/api/v1/usuarios?page&limit&rol&estado` | Listar usuarios | HU-13 |
| GET | `/api/v1/usuarios?q` | Buscar usuarios | HU-14 |
| GET | `/api/v1/usuarios/:id` | Ver el detalle de un usuario | HU-15 |
| PUT | `/api/v1/usuarios/:id` | Editar un usuario | HU-16 |
| PATCH | `/api/v1/usuarios/:id/estado` | Cambiar el estado de un usuario | HU-17 |
| DELETE | `/api/v1/usuarios/:id` | Eliminar un usuario | HU-18 |
| GET | `/api/v1/usuarios/me` | Ver mi información | HU-19 |
| PUT | `/api/v1/usuarios/me` | Editar mi información | HU-20 |
| GET | `/api/v1/reportes/usuarios?rol&estado&formato` | Generar el reporte de usuarios | HU-21 |

**Pantallas (frontend vanilla):**

- Configuración › Usuarios › Nuevo usuario — HU-12
- Configuración › Usuarios (listado) — HU-13
- Configuración › Usuarios (buscador) — HU-14
- Configuración › Usuarios › Detalle — HU-15
- Configuración › Usuarios › Editar — HU-16
- Configuración › Usuarios (Cambiar estado) — HU-17
- Configuración › Usuarios (Eliminar) — HU-18
- Mi perfil — HU-19
- Mi perfil › Editar — HU-20
- Configuración › Usuarios › Reporte — HU-21

**Modelo de datos (lógico):**

*Usuario*

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_usuario | INT | PK |
| nombre | VARCHAR(50) |  |
| apellido | VARCHAR(50) |  |
| tipo_documento | ENUM('CC','CE','NIT','PAS') |  |
| documento | VARCHAR(15) | único |
| ubicacion | VARCHAR(100) |  |
| correo | VARCHAR(100) | único, válido |
| celular | VARCHAR(10) |  |
| direccion | VARCHAR(120) |  |
| id_rol | INT | FK |
| contrasena_hash | VARCHAR(255) |  |
| estado | ENUM('activo','inactivo') |  |

**Reglas de negocio:**

- **RN-03**: El correo y el documento son únicos; solo se elimina un usuario sin dependencias y nunca el único Administrador.

**Validaciones de campos por historia:**

- HU-12: nombre y apellido (2–50); tipo_documento; documento (5–15, único); correo (válido, único); id_rol; contraseña (≥8, mayúscula, minúscula y signo de puntuación)

## Pantallas (UI) — Frontend *(Atomic Design, vanilla)*

| Vista | Archivo | Roles |
|-------|---------|-------|
| Usuarios | `FRONTEND/src/pages/usuarios/usuarios.html` | Administrador |
| Mi perfil | `FRONTEND/src/pages/perfil/perfil.html` | Todos los roles autenticados |

**Endpoints consumidos** (solo desde `FRONTEND/src/services/*.js`): `GET /usuarios`, `POST /usuarios`, `PUT /usuarios/:id`, `PATCH /usuarios/:id/estado`, `DELETE /usuarios/:id`, `GET /reportes/usuarios?formato=pdf`, `GET /usuarios/me`, `PUT /usuarios/me`, `GET /roles`.

**Componentes**: tabla-datos, barra-filtros (texto, rol, estado), formulario-entidad, ficha-entidad (perfil), dialogo, boton (estado de carga del reporte).

**Interacciones**:
- Filtrar por texto, rol y estado.
- Crear (contraseña obligatoria) y editar (contraseña opcional).
- Activar o inactivar con confirmación; eliminar con confirmación.
- Descargar el reporte PDF con los filtros actuales.
- Perfil: ficha de solo lectura y formulario de actualización; tras guardar se refresca el nombre del encabezado.

**Estados de pantalla**: cargando (bloque `data-estado="cargando"`), vacío, error (mensaje y código de la API) y datos; paginación con `meta.page/limit/total`.

**Errores**: 401 → cierre de sesión y redirección a `login.html?motivo=sesion-expirada`; 403 → alerta «No tiene permisos…» o bloque 403 si el rol no puede ver la vista; 422 → error junto a cada campo (`details[].campo`) y alerta del formulario; 404/409 → alerta con el mensaje y el código de la API; 5xx → alerta con el código.

**Pruebas de UI**: checklist en `FRONTEND/docs/pruebas-ui.md` (éxito, error, responsive) y capturas en `FRONTEND/docs/capturas/`.

## Trazabilidad

| Historia spec | HU | RF | Excel |
|---|---|---|---|
| 1 | HU-12 | RF-USR-01, RF-USR-02 | HU_17 |
| 2 | HU-13 | RF-USR-03 | HU_15 |
| 3 | HU-14 | RF-USR-04 | HU_16 |
| 4 | HU-15 | RF-USR-05 | HU_19 |
| 5 | HU-16 | RF-USR-06 | HU_18 |
| 6 | HU-17 | RF-USR-07 | HU_21 |
| 7 | HU-18 | RF-USR-08, RF-USR-09 | HU_20 |
| 8 | HU-19 | RF-USR-10 | HU_14 |
| 9 | HU-20 | RF-USR-11 | HU_13 |
| 10 | HU-21 | RF-USR-12 | Inferida (ficha) |

