# Feature Specification: Créditos y abonos

**Feature Branch**: `010-creditos-abonos`  
**Created**: 2026-11-21  
**Status**: Clarified — implementado (backend + frontend); pendiente verificación de integración con MySQL.  
**Proyecto**: Sistema de Gestión de Compras, Inventario y Ventas (Almacén El Hueco (Medellín)) · **SRS**: `SRS-Almacen_El_hueco-v2.0.md` §4.10 · **Historias**: HU-80 – HU-94  
**Input**: "Gestiona la cartera de los mayoristas con crédito (cupo, día de pago acordado, saldo) y los abonos de los clientes a sus pedidos, que reducen el saldo del pedido y, si es a crédito, el del crédito. Actores: Administrador, Vendedor, Cliente."

> Spec generada a partir del SRS v2.0 y de las historias de usuario del proyecto. Respeta la estructura de `spec-template.md` de spec-kit; los encabezados van en español con su equivalente en inglés. Antes de `/speckit.plan`, ejecute `/speckit.clarify` si hay marcas `[NEEDS CLARIFICATION]`.

## Clarifications

### Session 2026-12-10

- Q: (TBD-07) ¿Hay cupo máximo, documentos exigidos e intereses de mora? → A: El cupo máximo lo fija el Administrador por cliente al crear el crédito; un pedido que lo supere responde 409 `CUPO_CREDITO_INSUFICIENTE`. El crédito solo se otorga a clientes mayoristas (409 `CLIENTE_NO_MAYORISTA`). En v1 **no se cobran intereses de mora**: el vencimiento cambia el estado a «vencido» (tarea programada) y `POST /creditos/:id/recordatorio` deja el recordatorio registrado en el historial; el envío por correo queda para una versión posterior. Los documentos para otorgar crédito se verifican fuera del sistema y se anotan en `condiciones`.
- Q: ¿Quién verifica los abonos? → A: El Administrador aprueba o rechaza (con motivo) los abonos pendientes. Las transferencias exigen la URL del soporte.
- Q: ¿El cliente puede registrar abonos? → A: Sí, a sus propios pedidos (`POST /clientes/me/pedidos/:id/abonos`); quedan pendientes de verificación.

## Escenarios de usuario y pruebas (User Scenarios & Testing) *(obligatorio)*

### Historia 1 — Crear un crédito (Prioridad: P1) · HU-80

**Como** Administrador, **quiero** otorgar un crédito a un cliente mayorista con cupo, día de pago y condiciones, **para** que cada crédito esté registrado y cumpla las políticas comerciales.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite que cada crédito esté registrado y cumpla las políticas comerciales.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `POST /api/v1/creditos` y en la pantalla «Créditos › Nuevo crédito», con los datos semilla, verificando los escenarios 1 a 3.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un cliente mayorista activo sin crédito habilitado, **cuando** registro cupo $ 5.000.000, día de pago 30, fecha de inicio, plazo y condiciones, **entonces** el crédito queda habilitado y veo «Se ha registrado correctamente el crédito».
2. **Dado** un cliente al detal o un cupo mayor al límite de la política, **cuando** guardo, **entonces** el sistema lo rechaza con el motivo (409/422).
3. **Dado** un Vendedor, **cuando** intenta otorgar un crédito, **entonces** el sistema responde 403.

### Historia 2 — Listar los créditos (Prioridad: P1) · HU-81

**Como** Administrador o Vendedor, **quiero** ver los créditos con cupo, saldo, fecha de pago y estado, **para** mantener actualizado el estado de cuenta de cada cliente.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite mantener actualizado el estado de cuenta de cada cliente.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/creditos?page&limit&estado&sort` y en la pantalla «Créditos (listado)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** créditos, **cuando** abro Créditos, **entonces** veo cliente, cupo, fecha de otorgamiento, saldo, próxima fecha de pago y estado, ordenables por fecha, valor, estado o cliente.
2. **Dado** que soy Vendedor, **cuando** abro la lista, **entonces** solo veo los créditos de mis clientes asignados.

### Historia 3 — Buscar créditos (Prioridad: P2) · HU-82

**Como** Administrador o Vendedor, **quiero** buscar créditos por cliente, código, fecha, estado o cupo, **para** hacer seguimiento a la cartera.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite hacer seguimiento a la cartera.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/creditos?criterio&q` y en la pantalla «Créditos (buscador)», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** el selector de criterio, **cuando** elijo «Cliente» y escribo su nombre en minúsculas, **entonces** veo sus créditos.

### Historia 4 — Ver el detalle de un crédito (Prioridad: P2) · HU-83

**Como** Administrador o Vendedor, **quiero** ver la información completa de un crédito, **para** conocer el estado de la cuenta del cliente.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite conocer el estado de la cuenta del cliente.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/creditos/:id` y en la pantalla «Créditos › Detalle (estado de cuenta)», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un crédito, **cuando** abro su detalle, **entonces** veo cliente, cupo, cupo disponible, fecha de emisión, plazo, día de pago, intereses (si aplica), estado, condiciones, pedidos a crédito con su saldo y abonos.

### Historia 5 — Cambiar el estado de un crédito (Prioridad: P2) · HU-84

**Como** Administrador, **quiero** cambiar el estado de un crédito, **para** informar al cliente y gestionar su cartera.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite informar al cliente y gestionar su cartera.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `PATCH /api/v1/creditos/:id/estado` y en la pantalla «Créditos › Detalle (Cambiar estado)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un crédito habilitado con saldo en cero, **cuando** lo finalizo, **entonces** queda finalizado y no admite pedidos nuevos a crédito.
2. **Dado** un Vendedor, **cuando** intenta finalizar o cerrar un crédito, **entonces** el sistema responde 403.

### Historia 6 — Anular un crédito (Prioridad: P2) · HU-85

**Como** Administrador, **quiero** anular un crédito, **para** impedir nuevos pedidos a crédito a quien no cumple las condiciones.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite impedir nuevos pedidos a crédito a quien no cumple las condiciones.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `PATCH /api/v1/creditos/:id/anulacion` y en la pantalla «Créditos › Detalle (Anular)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un crédito, **cuando** lo anulo con motivo y confirmo, **entonces** queda anulado, el cliente no puede hacer pedidos a crédito y su saldo pendiente sigue cobrable.
2. **Dado** un Vendedor, **cuando** intenta anular, **entonces** el sistema responde 403.

### Historia 7 — Consultar mis créditos (Prioridad: P2) · HU-86

**Como** Cliente, **quiero** ver y buscar mis créditos activos y pasados, **para** controlar mis cuentas por pagar.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite controlar mis cuentas por pagar.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/clientes/me/creditos?q&formato` y en la pantalla «Portal del cliente › Mis créditos», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** que inicié sesión, **cuando** abro Mis créditos, **entonces** veo monto, saldo, fecha de inicio, próxima fecha de pago y estado, del más reciente al más antiguo, y puedo descargar la lista en PDF o Excel.
2. **Dado** el buscador, **cuando** busco por código o fecha, **entonces** veo mis créditos coincidentes, sin opción de modificarlos.

### Historia 8 — Registrar un abono (bodega) (Prioridad: P1) · HU-87

**Como** Administrador o Vendedor, **quiero** registrar el pago parcial de un cliente a uno de sus pedidos, **para** llevar al día los saldos del pedido y del crédito.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite llevar al día los saldos del pedido y del crédito.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `POST /api/v1/pedidos/:id/abonos` y en la pantalla «Pedidos › Detalle (Registrar abono); Créditos › Detalle (Registrar abono)», con los datos semilla, verificando los escenarios 1 a 3.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un pedido con saldo $ 900.000, **cuando** registro un abono por transferencia de $ 300.000 con su soporte, **entonces** se crea el abono pagado, el saldo del pedido baja a $ 600.000 (y el del crédito si es a crédito) y veo «Se ha realizado correctamente el abono».
2. **Dado** un valor de 0 o mayor que el saldo, **cuando** lo registro, **entonces** veo «No se ha podido realizar el abono» con el motivo.
3. **Dado** que el abono paga el total, **cuando** se registra, **entonces** el pedido queda pagado y se genera el comprobante en PDF.

### Historia 9 — Registrar un abono como cliente (Prioridad: P2) · HU-88

**Como** Cliente, **quiero** reportar un pago parcial de mi pedido con el soporte de la transferencia, **para** que la bodega lo aplique sin que yo tenga que ir.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite que la bodega lo aplique sin que yo tenga que ir.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `POST /api/v1/clientes/me/pedidos/:id/abonos`, `PATCH /api/v1/abonos/:id/verificacion` y en la pantalla «Portal del cliente › Mis pedidos › Reportar abono; Créditos › Abonos por verificar», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** uno de mis pedidos con saldo, **cuando** reporto un abono por transferencia con el soporte, **entonces** queda pendiente y la bodega recibe la alerta para verificarlo.
2. **Dado** un abono pendiente, **cuando** la bodega lo verifica, **entonces** pasa a pagado y se aplica al saldo; si lo rechaza, recibo el motivo.

### Historia 10 — Listar abonos (Prioridad: P1) · HU-89

**Como** Administrador, Vendedor o Cliente, **quiero** ver los abonos realizados, **para** tener un resumen claro de los pagos de cada cliente.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite tener un resumen claro de los pagos de cada cliente.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/abonos?page&limit&cliente&estado`, `GET /api/v1/clientes/me/abonos` y en la pantalla «Créditos › Abonos; Portal del cliente › Mis abonos», con los datos semilla, verificando los escenarios 1 a 3.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** abonos, **cuando** abro la lista, **entonces** veo código, cliente, pedido, valor abonado, fecha, saldo restante y estado, paginados.
2. **Dado** que soy Cliente o Vendedor, **cuando** abro la lista, **entonces** solo veo los abonos que me corresponden.
3. **Dado** que no hay abonos, **cuando** abro la lista, **entonces** veo «No hay abonos aún».

### Historia 11 — Buscar abonos (Prioridad: P2) · HU-90

**Como** Administrador, Vendedor o Cliente, **quiero** buscar abonos por código, cliente, valor, fecha o saldo, **para** localizarlos rápidamente.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite localizarlos rápidamente.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/abonos?q` y en la pantalla «Créditos › Abonos (buscador)», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** el buscador, **cuando** busco por fecha y cliente, **entonces** veo los coincidentes en menos de 3 segundos o «No se encontraron resultados».

### Historia 12 — Ver el detalle de un abono (Prioridad: P2) · HU-91

**Como** Administrador, Vendedor o Cliente, **quiero** ver la información de un abono, **para** asegurarme de que esté bien registrado.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite asegurarme de que esté bien registrado.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/abonos/:id` y en la pantalla «Créditos › Abonos › Detalle», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un abono, **cuando** abro su detalle, **entonces** veo pedido, cliente, método de pago, valor, fecha, soporte, saldo restante del pedido y estado.

### Historia 13 — Anular un abono (Prioridad: P2) · HU-92

**Como** Administrador, **quiero** anular un abono mal registrado, **para** corregir los pagos.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite corregir los pagos.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `PATCH /api/v1/abonos/:id/anulacion` y en la pantalla «Créditos › Abonos › Detalle (Anular)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un abono pagado, **cuando** lo anulo con motivo y confirmo, **entonces** pasa a anulado, el saldo del pedido (y del crédito) aumenta en su valor y veo «Se ha anulado correctamente el abono».
2. **Dado** un abono ya anulado, **cuando** intento anularlo, **entonces** el sistema lo impide.

### Historia 14 — Generar el PDF de un abono (Prioridad: P2) · HU-93

**Como** Administrador, Vendedor o Cliente, **quiero** generar el comprobante de un abono en PDF, **para** tener un registro detallado de cada pago parcial.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite tener un registro detallado de cada pago parcial.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/abonos/:id/pdf` y en la pantalla «Créditos › Abonos › Detalle (PDF)», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un abono, **cuando** genero su PDF, **entonces** obtengo en menos de 5 segundos un comprobante de máximo 10 MB con código, cliente, pedido, valor, fecha y saldo restante.

### Historia 15 — Controlar los vencimientos de cartera (Prioridad: P2) · HU-94

**Como** Administrador o Vendedor, **quiero** ver los créditos cuyo día de pago se acerca o ya pasó con saldo, **para** cobrar a tiempo.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite cobrar a tiempo.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/creditos/por-vencer?dias=5`, `POST /api/v1/creditos/:id/recordatorio` y en la pantalla «Créditos › Cartera por vencer», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** créditos con día de pago en los próximos 5 días y saldo, **cuando** abro Cartera por vencer, **entonces** los veo con cliente, saldo y fecha, y puedo enviar un recordatorio por correo.
2. **Dado** un crédito con saldo al pasar su día de pago, **cuando** corre el proceso diario, **entonces** pasa a vencido y el cliente no puede hacer pedidos a crédito hasta pagar.

### Casos límite (Edge Cases)

- Abono por el total de la deuda: deja en cero todos los pedidos indicados y, si la política lo establece, se reliquidan intereses de mora (TBD-07).
- Cliente con crédito vencido intenta un pedido a crédito: se rechaza; puede pedir de contado.

## Requerimientos (Requirements) *(obligatorio)*

### Requerimientos funcionales (Functional Requirements)

- **FR-001**: El sistema DEBE permitir solo al Administrador crear créditos para clientes mayoristas activos con cupo, día de pago, fecha de inicio, plazo y condiciones, en estado habilitado. *(RF-CRE-01 · HU-80)*
- **FR-002**: El sistema DEBE validar las políticas comerciales (cliente mayorista, un solo crédito habilitado, cupo máximo configurado) antes de crear el crédito. *(RF-CRE-02 · HU-80)*
- **FR-003**: El sistema DEBE listar los créditos con cliente, cupo, fecha de otorgamiento, saldo, próxima fecha de pago y estado, ordenables y filtrables. *(RF-CRE-03 · HU-81)*
- **FR-004**: El sistema DEBE limitar al Vendedor a los créditos de sus clientes asignados. *(RF-CRE-04 · HU-81)*
- **FR-005**: El sistema DEBE buscar créditos por cliente, código, fecha, estado y cupo aprobado, eligiendo el criterio en un menú y sin distinguir mayúsculas. *(RF-CRE-05 · HU-82)*
- **FR-006**: El sistema DEBE mostrar el detalle del crédito con cupo, cupo disponible, fechas, condiciones, estado, pedidos a crédito y abonos. *(RF-CRE-06 · HU-83)*
- **FR-007**: El sistema DEBE permitir al Administrador cambiar el estado del crédito (habilitado, vencido, finalizado), con habilitado por defecto, e impedir finalizar créditos con saldo. *(RF-CRE-07 · HU-84)*
- **FR-008**: El sistema DEBE permitir solo al Administrador anular créditos con motivo, bloqueando nuevos pedidos a crédito y conservando el saldo cobrable. *(RF-CRE-08 · HU-85)*
- **FR-009**: El sistema DEBE mostrar al Cliente sus créditos ordenados del más reciente al más antiguo, con búsqueda y descarga en PDF o Excel, sin permitir modificaciones. *(RF-CRE-09 · HU-86)*
- **FR-010**: El sistema DEBE registrar abonos asociados a un pedido con cliente, método de pago, valor (> 0 y ≤ saldo), fecha, soporte y nota crédito opcional, en estado pagado. *(RF-CRE-10 · HU-87)*
- **FR-011**: El sistema DEBE actualizar en la misma transacción el saldo del pedido y, si es a crédito, el del crédito. *(RF-CRE-11 · HU-87)*
- **FR-012**: El sistema DEBE generar el comprobante del abono en PDF. *(RF-CRE-12 · HU-87)*
- **FR-013**: El sistema DEBE permitir al Cliente reportar abonos con soporte para sus pedidos, en estado pendiente. *(RF-CRE-13 · HU-88)*
- **FR-014**: El sistema DEBE permitir a la bodega verificar (pagado) o rechazar con motivo los abonos pendientes, aplicando al saldo solo los verificados. *(RF-CRE-14 · HU-88)*
- **FR-015**: El sistema DEBE listar los abonos con código, cliente, pedido, valor, fecha, saldo restante y estado, paginados, limitando al Cliente a los suyos y al Vendedor a los de sus clientes. *(RF-CRE-15 · HU-89)*
- **FR-016**: El sistema DEBE buscar abonos por código, cliente, valor, fecha y saldo restante sin distinguir mayúsculas, respetando la visibilidad por rol. *(RF-CRE-16 · HU-90)*
- **FR-017**: El sistema DEBE mostrar el detalle del abono con pedido, cliente, método, valor, fecha, soporte, saldo restante y estado. *(RF-CRE-17 · HU-91)*
- **FR-018**: El sistema DEBE anular abonos con confirmación y motivo, restituyendo el saldo del pedido y del crédito en la misma transacción. *(RF-CRE-18 · HU-92)*
- **FR-019**: El sistema DEBE generar el comprobante del abono en PDF en 5 segundos o menos. *(RF-CRE-19 · HU-93)*
- **FR-020**: El sistema DEBE listar los créditos con día de pago en los próximos 5 días y los vencidos con saldo, permitiendo enviar recordatorios. *(RF-CRE-20 · HU-94)*
- **FR-021**: El sistema DEBE marcar diariamente como vencidos los créditos con saldo después de su día de pago y bloquear sus nuevos pedidos a crédito. *(RF-CRE-21 · HU-94)*
- **FR-022**: Cupo máximo definido por el Administrador por cliente; documentos verificados fuera del sistema y anotados en `condiciones`; sin intereses de mora en v1 (ver Clarifications 2026-12-10, TBD-07).

### Requerimientos no funcionales aplicables

Aplican todos los principios de `constitution.md` y los RNF transversales del SRS §5. En particular:

- **RNF-PRI-02**: Un Cliente solo ve sus pedidos, créditos y abonos; un Vendedor solo los créditos y abonos de sus clientes asignados.
- **RNF-SAF-02**: Ninguna anulación (compra, pedido, venta, abono) debe dejar existencias o saldos inconsistentes: el ajuste de inventario y de cartera ocurre en la misma transacción que la anulación.

### Entidades clave (Key Entities)

- **Credito**: Cartera de un mayorista. Atributos: id_credito, codigo, id_cliente, cupo_aprobado, saldo, dia_pago, fecha_inicio, plazo_meses, condiciones, tasa_interes_mora, estado, motivo_anulacion, id_otorgado_por.
- **Abono**: Pago parcial. Atributos: id_abono, codigo, id_pedido, id_cliente, metodo_pago, valor, fecha, soporte_url, nota_credito, estado, registrado_por.

## Criterios de éxito (Success Criteria) *(obligatorio)*

### Resultados medibles (Measurable Outcomes)

- **SC-001**: El saldo del crédito coincide con la suma de saldos de sus pedidos en el 100 % de las pruebas.
- **SC-002**: El vendedor encuentra el estado de cuenta de un cliente en menos de 5 segundos.

## Supuestos (Assumptions)

- Se implementa después de (o junto con) las specs: 008-clientes, 009-pedidos.
- La autenticación JWT y la autorización por permisos están disponibles (spec de acceso); mientras no lo estén, los endpoints se prueban con un usuario semilla.

## Insumos para `/speckit.plan` (no normativo)

Detalle orientativo para el plan técnico. No reemplaza las decisiones del plan, pero cualquier desviación debe quedar justificada en `plan.md`.

**API REST sugerida** (base `/api/v1`, sobre `{ ok, data, meta, error }`):

| Método | Ruta | Propósito | HU |
|---|---|---|---|
| POST | `/api/v1/creditos` | Crear un crédito | HU-80 |
| GET | `/api/v1/creditos?page&limit&estado&sort` | Listar los créditos | HU-81 |
| GET | `/api/v1/creditos?criterio&q` | Buscar créditos | HU-82 |
| GET | `/api/v1/creditos/:id` | Ver el detalle de un crédito | HU-83 |
| PATCH | `/api/v1/creditos/:id/estado` | Cambiar el estado de un crédito | HU-84 |
| PATCH | `/api/v1/creditos/:id/anulacion` | Anular un crédito | HU-85 |
| GET | `/api/v1/clientes/me/creditos?q&formato` | Consultar mis créditos | HU-86 |
| POST | `/api/v1/pedidos/:id/abonos` | Registrar un abono (bodega) | HU-87 |
| POST | `/api/v1/clientes/me/pedidos/:id/abonos` | Registrar un abono como cliente | HU-88 |
| PATCH | `/api/v1/abonos/:id/verificacion` | Actualizar verificacion | HU-88 |
| GET | `/api/v1/abonos?page&limit&cliente&estado` | Listar abonos | HU-89 |
| GET | `/api/v1/clientes/me/abonos` | Listar o consultar abonos | HU-89 |
| GET | `/api/v1/abonos?q` | Buscar abonos | HU-90 |
| GET | `/api/v1/abonos/:id` | Ver el detalle de un abono | HU-91 |
| PATCH | `/api/v1/abonos/:id/anulacion` | Anular un abono | HU-92 |
| GET | `/api/v1/abonos/:id/pdf` | Generar el PDF de un abono | HU-93 |
| GET | `/api/v1/creditos/por-vencer?dias=5` | Controlar los vencimientos de cartera | HU-94 |
| POST | `/api/v1/creditos/:id/recordatorio` | Registrar (recordatorio) | HU-94 |

**Pantallas (frontend vanilla):**

- Créditos › Nuevo crédito — HU-80
- Créditos (listado) — HU-81
- Créditos (buscador) — HU-82
- Créditos › Detalle (estado de cuenta) — HU-83
- Créditos › Detalle (Cambiar estado) — HU-84
- Créditos › Detalle (Anular) — HU-85
- Portal del cliente › Mis créditos — HU-86
- Pedidos › Detalle (Registrar abono); Créditos › Detalle (Registrar abono) — HU-87
- Portal del cliente › Mis pedidos › Reportar abono; Créditos › Abonos por verificar — HU-88
- Créditos › Abonos; Portal del cliente › Mis abonos — HU-89
- Créditos › Abonos (buscador) — HU-90
- Créditos › Abonos › Detalle — HU-91
- Créditos › Abonos › Detalle (Anular) — HU-92
- Créditos › Abonos › Detalle (PDF) — HU-93
- Créditos › Cartera por vencer — HU-94

**Modelo de datos (lógico):**

*Credito*

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_credito | INT | PK |
| codigo | VARCHAR(15) | único |
| id_cliente | INT | FK, mayorista activo |
| cupo_aprobado | DECIMAL(14,2) | > 0 |
| saldo | DECIMAL(14,2) | ≥ 0, calculado |
| dia_pago | TINYINT | 1–28 |
| fecha_inicio | DATE |  |
| plazo_meses | TINYINT |  |
| condiciones | VARCHAR(500) |  |
| tasa_interes_mora | DECIMAL(5,2) | opcional (TBD-07) |
| estado | ENUM('habilitado','vencido','finalizado','anulado') |  |
| motivo_anulacion | VARCHAR(200) |  |
| id_otorgado_por | INT | FK |

*Abono*

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_abono | INT | PK |
| codigo | VARCHAR(20) | único |
| id_pedido | INT | FK, obligatorio |
| id_cliente | INT | FK |
| metodo_pago | ENUM('efectivo','transferencia') |  |
| valor | DECIMAL(14,2) | > 0, ≤ saldo |
| fecha | DATETIME |  |
| soporte_url | VARCHAR(255) | comprobante de transferencia |
| nota_credito | VARCHAR(100) | opcional |
| estado | ENUM('pendiente','pagado','anulado') |  |
| registrado_por | ENUM('bodega','cliente') |  |

**Reglas de negocio:**

- **RN-18**: Solo el Administrador otorga créditos y solo a clientes mayoristas activos; un cliente tiene un solo crédito habilitado.
- **RN-19**: El saldo del crédito es la suma de los saldos de los pedidos a crédito; el cliente debe tenerlo en cero en su día de pago; si no, el crédito pasa a vencido y no admite pedidos nuevos a crédito.
- **RN-20**: Todo abono se asocia a un pedido y no supera su saldo; los abonos registrados por la bodega quedan pagados y los registrados por el cliente quedan pendientes hasta su verificación.
- **RN-21**: Anular un abono restituye el saldo del pedido y del crédito en la misma transacción.

**Validaciones de campos por historia:**

- HU-80: id_cliente (mayorista activo); cupo_aprobado (> 0, ≤ cupo máximo de la política); dia_pago (1–28); fecha_inicio; plazo_meses (1–24); condiciones (≤500); tasa_interes_mora (opcional)
- HU-87: id_pedido (con saldo); metodo_pago (efectivo | transferencia); valor (> 0, ≤ saldo); soporte (imagen o PDF ≤ 2 MB, obligatorio si es transferencia); nota_credito (opcional)

## Pantallas (UI) — Frontend *(Atomic Design, vanilla)*

| Vista | Archivo | Roles |
|-------|---------|-------|
| Créditos y abonos | `FRONTEND/src/pages/creditos/creditos.html` | Administrador, Vendedor (consulta y registro de abonos), Cliente (los suyos) |

**Endpoints consumidos** (solo desde `FRONTEND/src/services/*.js`): `GET /creditos`, `GET /clientes/me/creditos`, `POST /creditos`, `PATCH /creditos/:id/estado`, `PATCH /creditos/:id/anulacion`, `GET /abonos`, `GET /clientes/me/abonos`, `POST /pedidos/:id/abonos`, `POST /clientes/me/pedidos/:id/abonos`, `PATCH /abonos/:id/verificacion`, `PATCH /abonos/:id/anulacion`, `GET /abonos/:id/pdf`, `GET /creditos/por-vencer`, `POST /creditos/:id/recordatorio`, `GET /clientes`.

**Componentes**: dos tabla-datos (créditos y abonos) con su barra-filtros, formulario-entidad (crédito, estado, abono), dialogo con motivo.

**Interacciones**:
- Aprobar o rechazar solo los abonos pendientes; anular con motivo.
- Registrar un abono indicando el pedido; con `?pedido=` el diálogo se abre con ese pedido.
- Descargar el comprobante PDF del abono.
- En «Cartera por vencer», registrar un recordatorio por crédito (HU-94).

**Estados de pantalla**: cargando (bloque `data-estado="cargando"`), vacío, error (mensaje y código de la API) y datos; paginación con `meta.page/limit/total`.

**Errores**: 401 → cierre de sesión y redirección a `login.html?motivo=sesion-expirada`; 403 → alerta «No tiene permisos…» o bloque 403 si el rol no puede ver la vista; 422 → error junto a cada campo (`details[].campo`) y alerta del formulario; 404/409 → alerta con el mensaje y el código de la API; 5xx → alerta con el código.

**Pruebas de UI**: checklist en `FRONTEND/docs/pruebas-ui.md` (éxito, error, responsive) y capturas en `FRONTEND/docs/capturas/`.

## Trazabilidad

| Historia spec | HU | RF | Excel |
|---|---|---|---|
| 1 | HU-80 | RF-CRE-01, RF-CRE-02 | HU_85 |
| 2 | HU-81 | RF-CRE-03, RF-CRE-04 | HU_83, HU_89 |
| 3 | HU-82 | RF-CRE-05 | HU_84, HU_90 |
| 4 | HU-83 | RF-CRE-06 | HU_86, HU_91 |
| 5 | HU-84 | RF-CRE-07 | HU_87 |
| 6 | HU-85 | RF-CRE-08 | HU_88 |
| 7 | HU-86 | RF-CRE-09 | HU_92, HU_93 |
| 8 | HU-87 | RF-CRE-10, RF-CRE-11, RF-CRE-12 | HU_105, HU_130 |
| 9 | HU-88 | RF-CRE-13, RF-CRE-14 | HU_117 |
| 10 | HU-89 | RF-CRE-15 | HU_103, HU_115, HU_128 |
| 11 | HU-90 | RF-CRE-16 | HU_104, HU_116, HU_129 |
| 12 | HU-91 | RF-CRE-17 | HU_106, HU_118, HU_131 |
| 13 | HU-92 | RF-CRE-18 | HU_107 |
| 14 | HU-93 | RF-CRE-19 | HU_108, HU_119, HU_132 |
| 15 | HU-94 | RF-CRE-20, RF-CRE-21 | Inferida (ficha) |

