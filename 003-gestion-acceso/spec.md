# Feature Specification: Gestión de acceso

**Feature Branch**: `003-gestion-acceso`  
**Created**: 2026-11-21  
**Status**: Clarified — implementado (backend + frontend); pendiente verificación de integración con MySQL.  
**Proyecto**: Sistema de Gestión de Compras, Inventario y Ventas (Almacén El Hueco (Medellín)) · **SRS**: `SRS-Almacen_El_hueco-v2.0.md` §4.3 · **Historias**: HU-22 – HU-26  
**Input**: "Controla el ingreso al sistema, el registro de clientes y la recuperación de contraseña. Actores: Administrador, Vendedor, Cliente."

> Spec generada a partir del SRS v2.0 y de las historias de usuario del proyecto. Respeta la estructura de `spec-template.md` de spec-kit; los encabezados van en español con su equivalente en inglés. Antes de `/speckit.plan`, ejecute `/speckit.clarify` si hay marcas `[NEEDS CLARIFICATION]`.

## Clarifications

### Session 2026-12-10

- Q: (FR-008) ¿El cliente que se registra en línea queda activo de inmediato o requiere aprobación de la bodega? → A: Queda **activo de inmediato** con rol Cliente y tipo de cliente «Al Detal». La bodega puede inactivarlo después (spec 008).
- Q: (TBD-02) ¿Cómo se entrega el enlace de recuperación de contraseña? → A: v1 no tiene servicio de correo. El token se guarda como SHA-256 en `TokenRecuperacion` (migración 012), vale 30 minutos y es de un solo uso. Fuera de producción la API devuelve `token_desarrollo` para pruebas; en producción solo responde el mensaje genérico. El envío por correo queda para una versión posterior.
- Q: ¿Dónde guarda el frontend el JWT? → A: En `sessionStorage`. Nunca se muestra en el HTML ni en la consola. Un 401 borra la sesión y lleva al login; el cierre de sesión revoca el `jti` con `POST /auth/logout`.

## Escenarios de usuario y pruebas (User Scenarios & Testing) *(obligatorio)*

### Historia 1 — Iniciar sesión (Prioridad: P1) · HU-22

**Como** Usuario registrado, **quiero** ingresar con mi usuario (correo) y contraseña, **para** usar el sistema.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite usar el sistema.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `POST /api/v1/auth/login` y en la pantalla «Inicio de sesión», con los datos semilla, verificando los escenarios 1 a 3.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** credenciales correctas de un usuario activo, **cuando** ingreso, **entonces** veo «Sesión iniciada» y entro al inicio de mi rol.
2. **Dado** credenciales incorrectas, **cuando** ingreso, **entonces** veo «El usuario o la contraseña son incorrectos» (401).
3. **Dado** campos vacíos, **cuando** intento ingresar, **entonces** el sistema lo indica sin enviar la petición.

### Historia 2 — Cerrar sesión (Prioridad: P1) · HU-23

**Como** Usuario autenticado, **quiero** cerrar mi sesión, **para** evitar que otros usen mi cuenta.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite evitar que otros usen mi cuenta.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `POST /api/v1/auth/logout` y en la pantalla «Menú de usuario › Cerrar sesión», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** una sesión activa, **cuando** confirmo cerrar sesión, **entonces** el token se invalida en el servidor y veo «Se ha cerrado la sesión correctamente».

### Historia 3 — Recuperar la contraseña (Prioridad: P1) · HU-24

**Como** Usuario registrado, **quiero** solicitar el restablecimiento con mi correo, **para** recuperarla en caso de olvido.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite recuperarla en caso de olvido.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `POST /api/v1/auth/recuperar` y en la pantalla «Recuperar contraseña», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un correo válido, **cuando** envío el formulario, **entonces** veo «Se ha enviado el procedimiento para restablecer la contraseña» (si el correo existe, recibe un enlace de 30 minutos).
2. **Dado** un correo con formato inválido, **cuando** envío, **entonces** el sistema lo señala.

### Historia 4 — Restablecer la contraseña (Prioridad: P1) · HU-25

**Como** Usuario registrado, **quiero** definir una nueva contraseña, **para** ingresar nuevamente.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite ingresar nuevamente.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `POST /api/v1/auth/restablecer` y en la pantalla «Restablecer contraseña», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un enlace vigente, **cuando** ingreso contraseña y confirmación iguales con al menos 8 caracteres, una mayúscula, una minúscula y un signo de puntuación, **entonces** veo «Se ha restablecido correctamente la contraseña».
2. **Dado** que no cumple la política o no coincide, **cuando** guardo, **entonces** veo «No se ha podido restablecer la contraseña» con el motivo.

### Historia 5 — Registrarme como cliente (Prioridad: P1) · HU-26

**Como** Visitante, **quiero** crear mi cuenta de cliente, **para** hacer pedidos y consultar mis créditos y abonos.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite hacer pedidos y consultar mis créditos y abonos.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `POST /api/v1/auth/registro` y en la pantalla «Registro de cliente», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** nombre, apellido, documento o NIT, correo, celular, dirección, ciudad, contraseña válida y la autorización de datos, **cuando** me registro, **entonces** se crea mi usuario Cliente y mi ficha de cliente al detal, pendiente de clasificación como mayorista por la bodega.
2. **Dado** un documento o correo ya registrado, **cuando** me registro, **entonces** el sistema responde 409.

### Casos límite (Edge Cases)

- Cierre de sesión con el token ya vencido: se considera cerrada y se redirige al inicio.

## Requerimientos (Requirements) *(obligatorio)*

### Requerimientos funcionales (Functional Requirements)

- **FR-001**: El sistema DEBE autenticar con usuario (correo) y contraseña obligatorios, validando que sean correctos y que la cuenta esté activa. *(RF-ACC-01 · HU-22)*
- **FR-002**: El sistema DEBE mostrar los mensajes de éxito y error definidos y bloquear temporalmente tras 5 intentos fallidos. *(RF-ACC-02 · HU-22)*
- **FR-003**: El sistema DEBE cerrar la sesión con confirmación, invalidando el token en el servidor. *(RF-ACC-03 · HU-23)*
- **FR-004**: El sistema DEBE enviar un enlace de restablecimiento de un solo uso y 30 minutos de vigencia, mostrando el mismo mensaje exista o no el correo. *(RF-ACC-04 · HU-24)*
- **FR-005**: El sistema DEBE restablecer la contraseña con un enlace vigente, exigiendo coincidencia y la política de complejidad. *(RF-ACC-05 · HU-25)*
- **FR-006**: El sistema DEBE permitir el registro de clientes con sus datos, contraseña y autorización de datos, creando su ficha como cliente al detal. *(RF-ACC-06 · HU-26)*
- **FR-007**: El sistema DEBE vincular la cuenta a la ficha existente cuando el documento ya esté registrado por la bodega y no tenga usuario. *(RF-ACC-07 · HU-26)*
- **FR-008**: El cliente registrado en línea queda activo de inmediato con rol Cliente y tipo «Al Detal»; no requiere aprobación previa (ver Clarifications 2026-12-10).

### Requerimientos no funcionales aplicables

Aplican todos los principios de `constitution.md` y los RNF transversales del SRS §5. En particular:

- **RNF-SEG-02**: Las contraseñas deben almacenarse con bcrypt (costo 10 o mayor), mostrarse siempre enmascaradas y nunca devolverse en respuestas.
- **RNF-SEG-03**: Todo endpoint, salvo inicio de sesión, registro, recuperación de contraseña y catálogo público, debe exigir un token JWT válido; el token expira a las 8 horas y se invalida al cerrar sesión.
- **RNF-SEG-05**: Tras 5 intentos fallidos de inicio de sesión en 15 minutos para un mismo usuario, el sistema debe bloquear nuevos intentos durante 15 minutos.

### Entidades clave (Key Entities)

- **TokenRecuperacion**: Enlace de restablecimiento. Atributos: id_token, id_usuario, token_hash, expira_en, usado.

## Criterios de éxito (Success Criteria) *(obligatorio)*

### Resultados medibles (Measurable Outcomes)

- **SC-001**: El 95 % de los inicios de sesión responde en menos de 2 segundos.

## Supuestos (Assumptions)

- Se implementa después de (o junto con) las specs: 002-gestion-usuarios.
- La autenticación JWT y la autorización por permisos están disponibles (spec de acceso); mientras no lo estén, los endpoints se prueban con un usuario semilla.

## Insumos para `/speckit.plan` (no normativo)

Detalle orientativo para el plan técnico. No reemplaza las decisiones del plan, pero cualquier desviación debe quedar justificada en `plan.md`.

**API REST sugerida** (base `/api/v1`, sobre `{ ok, data, meta, error }`):

| Método | Ruta | Propósito | HU |
|---|---|---|---|
| POST | `/api/v1/auth/login` | Iniciar sesión | HU-22 |
| POST | `/api/v1/auth/logout` | Cerrar sesión | HU-23 |
| POST | `/api/v1/auth/recuperar` | Recuperar la contraseña | HU-24 |
| POST | `/api/v1/auth/restablecer` | Restablecer la contraseña | HU-25 |
| POST | `/api/v1/auth/registro` | Registrarme como cliente | HU-26 |

**Pantallas (frontend vanilla):**

- Inicio de sesión — HU-22
- Menú de usuario › Cerrar sesión — HU-23
- Recuperar contraseña — HU-24
- Restablecer contraseña — HU-25
- Registro de cliente — HU-26

**Modelo de datos (lógico):**

*TokenRecuperacion*

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_token | INT | PK |
| id_usuario | INT | FK |
| token_hash | VARCHAR(255) |  |
| expira_en | DATETIME | +30 min |
| usado | BOOLEAN |  |

**Reglas de negocio:**

- **RN-04**: La contraseña tiene mínimo 8 caracteres con una mayúscula, una minúscula y un signo de puntuación.

## Pantallas (UI) — Frontend *(Atomic Design, vanilla)*

| Vista | Archivo | Roles |
|-------|---------|-------|
| Iniciar sesión | `FRONTEND/src/pages/acceso/login.html` | Público |
| Crear cuenta de cliente | `FRONTEND/src/pages/acceso/registro.html` | Público |
| Recuperar contraseña | `FRONTEND/src/pages/acceso/recuperar.html` | Público |
| Restablecer contraseña | `FRONTEND/src/pages/acceso/restablecer.html` | Público |

**Endpoints consumidos** (solo desde `FRONTEND/src/services/*.js`): `POST /auth/login`, `POST /auth/logout`, `POST /auth/recuperar`, `POST /auth/restablecer`, `POST /auth/registro`.

**Componentes**: plantilla autenticacion, campo-formulario, alerta, boton (estado de carga).

**Interacciones**:
- Login: redirige a la vista inicial del rol o a la ruta `volver` (solo del mismo origen); muestra el motivo de llegada (sesión expirada, cerrada, requiere sesión).
- Registro: valida la coincidencia de contraseñas y la autorización de datos antes de enviar; 409 por correo o documento duplicado.
- Recuperar: mensaje genérico; en desarrollo muestra el enlace con `token_desarrollo`.
- Restablecer: toma el token de la URL y redirige al login al terminar.

**Estados de pantalla**: cargando (bloque `data-estado="cargando"`), vacío, error (mensaje y código de la API) y datos; paginación con `meta.page/limit/total`.

**Errores**: 401 → cierre de sesión y redirección a `login.html?motivo=sesion-expirada`; 403 → alerta «No tiene permisos…» o bloque 403 si el rol no puede ver la vista; 422 → error junto a cada campo (`details[].campo`) y alerta del formulario; 404/409 → alerta con el mensaje y el código de la API; 5xx → alerta con el código.

**Pruebas de UI**: checklist en `FRONTEND/docs/pruebas-ui.md` (éxito, error, responsive) y capturas en `FRONTEND/docs/capturas/`.

## Trazabilidad

| Historia spec | HU | RF | Excel |
|---|---|---|---|
| 1 | HU-22 | RF-ACC-01, RF-ACC-02 | HU_22 |
| 2 | HU-23 | RF-ACC-03 | HU_23 |
| 3 | HU-24 | RF-ACC-04 | HU_24 |
| 4 | HU-25 | RF-ACC-05 | HU_25 |
| 5 | HU-26 | RF-ACC-06, RF-ACC-07 | Inferida (ficha) |

