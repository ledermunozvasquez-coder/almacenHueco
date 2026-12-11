# Feature Specification: Clientes

**Feature Branch**: `008-clientes`  
**Created**: 2026-11-21  
**Status**: Clarified — implementado (backend + frontend); pendiente verificación de integración con MySQL.  
**Proyecto**: Sistema de Gestión de Compras, Inventario y Ventas (Almacén El Hueco (Medellín)) · **SRS**: `SRS-Almacen_El_hueco-v2.0.md` §4.8 · **Historias**: HU-60 – HU-66  
**Input**: "Gestiona la información de los clientes, su tipo (mayorista o detal), su ciudad (para envíos) y el vendedor asignado. Actores: Administrador, Vendedor."

> Spec generada a partir del SRS v2.0 y de las historias de usuario del proyecto. Respeta la estructura de `spec-template.md` de spec-kit; los encabezados van en español con su equivalente en inglés. Antes de `/speckit.plan`, ejecute `/speckit.clarify` si hay marcas `[NEEDS CLARIFICATION]`.

## Clarifications

### Session 2026-12-10

- Q: ¿Qué exige un cliente mayorista? → A: NIT y razón social (422 `MAYORISTA_SIN_RAZON_SOCIAL`).
- Q: ¿Es obligatoria la autorización de tratamiento de datos? → A: Sí (Ley 1581 de 2012): se guarda con su fecha y no se puede retirar desde la edición (422 `AUTORIZACION_OBLIGATORIA`).
- Q: ¿Quién asigna el vendedor? → A: El Administrador. Debe ser un usuario activo con rol Vendedor (422 `VENDEDOR_NO_VALIDO`). Un documento repetido responde 409 `DOCUMENTO_CLIENTE_DUPLICADO`.

## Escenarios de usuario y pruebas (User Scenarios & Testing) *(obligatorio)*

### Historia 1 — Agregar un cliente (Prioridad: P1) · HU-60

**Como** Administrador o Vendedor, **quiero** registrar un cliente con su tipo, NIT o documento, contacto y ubicación, **para** gestionarlo en el sistema.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite gestionarlo en el sistema.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `POST /api/v1/clientes` y en la pantalla «Clientes › Nuevo cliente», con los datos semilla, verificando los escenarios 1 a 3.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** tipo mayorista, NIT, razón social, nombre de contacto, apellido, documento, correo, teléfono, dirección, ciudad y la autorización de datos, **cuando** guardo, **entonces** veo el mensaje de registro exitoso.
2. **Dado** un NIT o razón social ya registrados, **cuando** guardo, **entonces** el sistema responde 409.
3. **Dado** un cliente al detal sin NIT, **cuando** guardo con documento personal, **entonces** se registra (NIT y razón social son obligatorios solo para mayoristas que sean empresa).

### Historia 2 — Listar clientes (Prioridad: P1) · HU-61

**Como** Administrador o Vendedor, **quiero** ver los clientes registrados, **para** consultar su información.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite consultar su información.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/clientes?page&limit&tipo&estado` y en la pantalla «Clientes (listado)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** clientes, **cuando** abro Clientes, **entonces** veo razón social o nombre, contacto, documento, correo, teléfono, ciudad, tipo y estado, paginados si superan 10.
2. **Dado** un error al cargar, **cuando** abro la lista, **entonces** veo «No se han podido cargar los clientes. Intente nuevamente».

### Historia 3 — Buscar clientes (Prioridad: P1) · HU-62

**Como** Administrador o Vendedor, **quiero** buscar clientes por nombre o documento, **para** encontrar rápidamente uno específico.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite encontrar rápidamente uno específico.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/clientes?q` y en la pantalla «Clientes (buscador)», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** el buscador, **cuando** escribo, **entonces** los resultados se filtran en tiempo real; si no hay coincidencias, veo un mensaje.

### Historia 4 — Ver el detalle de un cliente (Prioridad: P2) · HU-63

**Como** Administrador o Vendedor, **quiero** ver toda la información de un cliente, **para** gestionarlo.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite gestionarlo.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/clientes/:id` y en la pantalla «Clientes › Detalle», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** la lista, **cuando** pulso Ver detalle, **entonces** veo todos sus datos, su crédito (si tiene) y sus últimos pedidos.
2. **Dado** un error al cargar, **cuando** abro el detalle, **entonces** veo «No se pudo cargar la información del cliente. Por favor intente de nuevo».

### Historia 5 — Editar un cliente (Prioridad: P2) · HU-64

**Como** Administrador o Vendedor, **quiero** actualizar los datos de un cliente, **para** tenerlos completos y al día.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite tenerlos completos y al día.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `PUT /api/v1/clientes/:id` y en la pantalla «Clientes › Editar», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un cliente, **cuando** edito su teléfono y guardo, **entonces** veo «Datos del cliente actualizados correctamente»; si falla, veo el mensaje de error.

### Historia 6 — Eliminar un cliente (Prioridad: P3) · HU-65

**Como** Administrador, **quiero** eliminar un cliente sin pedidos, **para** mantener organizada la base de datos.

**Por qué esta prioridad (Why this priority)**: Prioridad Baja en el backlog del proyecto. Aporta valor porque permite mantener organizada la base de datos.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `DELETE /api/v1/clientes/:id` y en la pantalla «Clientes (Eliminar)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un cliente sin pedidos, **cuando** lo elimino y confirmo, **entonces** se elimina y se notifica el resultado.
2. **Dado** un cliente con pedidos, **cuando** intento eliminarlo, **entonces** el sistema lo impide (409).

### Historia 7 — Cambiar el estado de un cliente (Prioridad: P2) · HU-66

**Como** Administrador, **quiero** activar o desactivar un cliente, **para** controlar sus operaciones.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite controlar sus operaciones.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `PATCH /api/v1/clientes/:id/estado` y en la pantalla «Clientes (interruptor de estado)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un cliente activo, **cuando** lo desactivo con el interruptor, **entonces** no puede hacer pedidos ni compras nuevas.
2. **Dado** un cliente con pedidos pendientes, **cuando** intento desactivarlo, **entonces** veo una advertencia y debo confirmar.

### Casos límite (Edge Cases)

- Cliente al detal que pasa a mayorista: el cambio aplica a los pedidos nuevos, no a los ya creados.
- Cliente fuera de Medellín: sus pedidos se marcan para envío por transportadora.

## Requerimientos (Requirements) *(obligatorio)*

### Requerimientos funcionales (Functional Requirements)

- **FR-001**: El sistema DEBE registrar clientes con tipo (mayorista o detal), NIT y razón social (para empresas), contacto, documento, correo, teléfono, dirección, ciudad, vendedor asignado y autorización de datos. *(RF-CLI-01 · HU-60)*
- **FR-002**: El sistema DEBE exigir NIT y razón social únicos. *(RF-CLI-02 · HU-60)*
- **FR-003**: El sistema DEBE listar los clientes con nombre o razón social, contacto, documento, correo, teléfono, ciudad, tipo y estado, paginados, mostrando el mensaje definido ante errores. *(RF-CLI-03 · HU-61)*
- **FR-004**: El sistema DEBE buscar clientes por nombre, razón social, NIT o documento filtrando en tiempo real. *(RF-CLI-04 · HU-62)*
- **FR-005**: El sistema DEBE mostrar el detalle del cliente con sus datos, crédito y últimos pedidos, con el mensaje de error definido. *(RF-CLI-05 · HU-63)*
- **FR-006**: El sistema DEBE permitir editar los datos del cliente validando los campos obligatorios y mostrando los mensajes definidos. *(RF-CLI-06 · HU-64)*
- **FR-007**: El sistema DEBE eliminar clientes sin pedidos, con confirmación y notificación del resultado. *(RF-CLI-07 · HU-65)*
- **FR-008**: El sistema DEBE cambiar el estado del cliente con un interruptor, impedir operaciones nuevas a los inactivos y advertir cuando tenga pedidos pendientes. *(RF-CLI-08 · HU-66)*

### Requerimientos no funcionales aplicables

Aplican todos los principios de `constitution.md` y los RNF transversales del SRS §5. En particular:

- **RNF-PRI-01**: Los formularios de registro de clientes y proveedores deben mostrar el aviso de privacidad y exigir la autorización de tratamiento de datos (Ley 1581 de 2012).

### Entidades clave (Key Entities)

- **Cliente**: Cliente de la bodega. Atributos: id_cliente, id_usuario, tipo_cliente, nit, razon_social, nombre_contacto, apellido, tipo_documento, numero_documento, correo, telefono, direccion, ciudad, id_vendedor_asignado, acepta_tratamiento_datos, estado.

## Criterios de éxito (Success Criteria) *(obligatorio)*

### Resultados medibles (Measurable Outcomes)

- **SC-001**: Un vendedor registra un cliente en menos de 90 segundos.
- **SC-002**: El 0 % de los pedidos nuevos se crea para clientes inactivos.

## Supuestos (Assumptions)

- Se implementa después de (o junto con) las specs: 002-gestion-usuarios.
- La autenticación JWT y la autorización por permisos están disponibles (spec de acceso); mientras no lo estén, los endpoints se prueban con un usuario semilla.

## Insumos para `/speckit.plan` (no normativo)

Detalle orientativo para el plan técnico. No reemplaza las decisiones del plan, pero cualquier desviación debe quedar justificada en `plan.md`.

**API REST sugerida** (base `/api/v1`, sobre `{ ok, data, meta, error }`):

| Método | Ruta | Propósito | HU |
|---|---|---|---|
| POST | `/api/v1/clientes` | Agregar un cliente | HU-60 |
| GET | `/api/v1/clientes?page&limit&tipo&estado` | Listar clientes | HU-61 |
| GET | `/api/v1/clientes?q` | Buscar clientes | HU-62 |
| GET | `/api/v1/clientes/:id` | Ver el detalle de un cliente | HU-63 |
| PUT | `/api/v1/clientes/:id` | Editar un cliente | HU-64 |
| DELETE | `/api/v1/clientes/:id` | Eliminar un cliente | HU-65 |
| PATCH | `/api/v1/clientes/:id/estado` | Cambiar el estado de un cliente | HU-66 |

**Pantallas (frontend vanilla):**

- Clientes › Nuevo cliente — HU-60
- Clientes (listado) — HU-61
- Clientes (buscador) — HU-62
- Clientes › Detalle — HU-63
- Clientes › Editar — HU-64
- Clientes (Eliminar) — HU-65
- Clientes (interruptor de estado) — HU-66

**Modelo de datos (lógico):**

*Cliente*

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_cliente | INT | PK |
| id_usuario | INT | FK, opcional |
| tipo_cliente | ENUM('mayorista','detal') |  |
| nit | VARCHAR(15) | único si existe |
| razon_social | VARCHAR(100) | único si existe |
| nombre_contacto | VARCHAR(50) |  |
| apellido | VARCHAR(50) |  |
| tipo_documento | ENUM('CC','CE','NIT','PAS') |  |
| numero_documento | VARCHAR(15) | único |
| correo | VARCHAR(100) |  |
| telefono | VARCHAR(10) |  |
| direccion | VARCHAR(120) |  |
| ciudad | VARCHAR(60) |  |
| id_vendedor_asignado | INT | FK → Usuario, opcional |
| acepta_tratamiento_datos | BOOLEAN |  |
| estado | ENUM('activo','inactivo') |  |

**Reglas de negocio:**

- **RN-13**: NIT y razón social son únicos; un cliente inactivo no puede hacer pedidos ni compras; no se elimina un cliente con pedidos.

**Validaciones de campos por historia:**

- HU-60: tipo_cliente; nit (≤15, único) y razon_social (≤100, única) si es empresa; nombre_contacto y apellido (2–50); tipo y numero_documento (único); correo (válido); telefono (10 dígitos); direccion (≤120); ciudad (≤60); id_vendedor_asignado (opcional)

## Pantallas (UI) — Frontend *(Atomic Design, vanilla)*

| Vista | Archivo | Roles |
|-------|---------|-------|
| Clientes | `FRONTEND/src/pages/clientes/clientes.html` | Administrador, Vendedor |

**Endpoints consumidos** (solo desde `FRONTEND/src/services/*.js`): `GET /clientes`, `POST /clientes`, `PUT /clientes/:id`, `PATCH /clientes/:id/estado`, `DELETE /clientes/:id`, `GET /roles`, `GET /usuarios`.

**Componentes**: tabla-datos, barra-filtros (texto, tipo, estado), formulario-entidad (el select de vendedor solo es visible para el Administrador), dialogo.

**Interacciones**:
- Crear mayorista o detal con autorización de datos obligatoria.
- Inactivar: si hay pedidos pendientes la API responde 409 y la UI pide una segunda confirmación (`confirmar_pedidos_pendientes`).
- Eliminar (solo Administrador) con confirmación.

**Estados de pantalla**: cargando (bloque `data-estado="cargando"`), vacío, error (mensaje y código de la API) y datos; paginación con `meta.page/limit/total`.

**Errores**: 401 → cierre de sesión y redirección a `login.html?motivo=sesion-expirada`; 403 → alerta «No tiene permisos…» o bloque 403 si el rol no puede ver la vista; 422 → error junto a cada campo (`details[].campo`) y alerta del formulario; 404/409 → alerta con el mensaje y el código de la API; 5xx → alerta con el código.

**Pruebas de UI**: checklist en `FRONTEND/docs/pruebas-ui.md` (éxito, error, responsive) y capturas en `FRONTEND/docs/capturas/`.

## Trazabilidad

| Historia spec | HU | RF | Excel |
|---|---|---|---|
| 1 | HU-60 | RF-CLI-01, RF-CLI-02 | HU_70 |
| 2 | HU-61 | RF-CLI-03 | HU_72 |
| 3 | HU-62 | RF-CLI-04 | HU_69 |
| 4 | HU-63 | RF-CLI-05 | HU_71 |
| 5 | HU-64 | RF-CLI-06 | HU_72 |
| 6 | HU-65 | RF-CLI-07 | HU_73 |
| 7 | HU-66 | RF-CLI-08 | HU_74 |

