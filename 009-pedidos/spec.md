# Feature Specification: Pedidos

**Feature Branch**: `009-pedidos`  
**Created**: 2026-11-21  
**Status**: Clarified — implementado (backend + frontend); pendiente verificación de integración con MySQL.  
**Proyecto**: Sistema de Gestión de Compras, Inventario y Ventas (Almacén El Hueco (Medellín)) · **SRS**: `SRS-Almacen_El_hueco-v2.0.md` §4.9 · **Historias**: HU-67 – HU-79  
**Input**: "Gestiona los pedidos de los clientes (tomados por la bodega o hechos por el cliente): separación de productos por 24 horas, confirmación, preparación, pago o cargo al crédito, entrega o envío por transportadora, anulación e informes. Actores: Administrador, Vendedor, Cliente."

> Spec generada a partir del SRS v2.0 y de las historias de usuario del proyecto. Respeta la estructura de `spec-template.md` de spec-kit; los encabezados van en español con su equivalente en inglés. Antes de `/speckit.plan`, ejecute `/speckit.clarify` si hay marcas `[NEEDS CLARIFICATION]`.

## Clarifications

### Session 2026-12-10

- Q: (FR-026) ¿Cuánto tiempo permanece en bodega un pedido confirmado y no recogido, y qué ocurre al vencer? → A: Al confirmarse, el pedido reserva las existencias por **24 horas** (`fecha_vencimiento`). Los próximos a vencer se listan en `GET /pedidos/por-vencer` (sección de la vista); una tarea programada (cada 5 minutos) anula con motivo «Vencido sin pago» los pedidos confirmados sin crédito y con saldo, y libera la reserva (HU-77). El cliente ve el motivo en sus pedidos; no hay aviso por correo en v1.
- Q: (FR-026) ¿Quién paga el flete? → A: **El cliente.** El valor se registra en el pedido (`valor_flete`, con transportadora y guía) y puede tomarse de la cotización de la spec 013.
- Q: ¿El cliente puede crear y consultar sus pedidos? → A: Sí: `POST/GET /clientes/me/pedidos`, limitado a sus propios pedidos. La bodega usa `/pedidos`.

## Escenarios de usuario y pruebas (User Scenarios & Testing) *(obligatorio)*

### Historia 1 — Crear un pedido (bodega) (Prioridad: P1) · HU-67

**Como** Administrador o Vendedor, **quiero** registrar el pedido de un cliente con método de pago y productos, **para** tener la información de los pedidos de mis clientes.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite tener la información de los pedidos de mis clientes.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `POST /api/v1/pedidos` y en la pantalla «Pedidos › Nuevo pedido», con los datos semilla, verificando los escenarios 1 a 3.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un cliente activo (lista desplegable) y al menos un producto con cantidad disponible, **cuando** registro el pedido, **entonces** se crea en estado pendiente con fecha del servidor, precios según el tipo de cliente, los productos quedan separados y veo «Se ha registrado correctamente el pedido».
2. **Dado** un total de 0 o sin productos, **cuando** registro, **entonces** veo «No se ha podido registrar el pedido» con el motivo.
3. **Dado** un cliente con crédito vigente y método de pago crédito, **cuando** registro, **entonces** el sistema verifica que el total no supere el cupo disponible (409 si lo supera).

### Historia 2 — Hacer un pedido como cliente (Prioridad: P1) · HU-68

**Como** Cliente, **quiero** crear un pedido desde el catálogo, **para** satisfacer mi demanda sin depender del chat.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite satisfacer mi demanda sin depender del chat.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `POST /api/v1/clientes/me/pedidos` y en la pantalla «Portal del cliente › Catálogo › Mi pedido», con los datos semilla, verificando los escenarios 1 a 3.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** que inicié sesión, **cuando** agrego productos al pedido y elijo el método de pago, **entonces** el cliente se autocompleta con mi usuario (no editable) y el pedido se crea pendiente con los productos separados.
2. **Dado** una cantidad mayor a la disponible, **cuando** confirmo, **entonces** el sistema me indica las unidades disponibles.
3. **Dado** el pedido creado, **cuando** la bodega lo confirma, **entonces** recibo un correo con el total y el plazo de 24 horas para pagar.

### Historia 3 — Agregar productos al pedido (Prioridad: P1) · HU-69

**Como** Administrador, Vendedor o Cliente, **quiero** buscar y agregar productos a un pedido, **para** incluir lo que el cliente necesita.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite incluir lo que el cliente necesita.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `POST /api/v1/pedidos/:id/productos` y en la pantalla «Pedidos › Detalle (Agregar producto)», con los datos semilla, verificando los escenarios 1 a 3.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un pedido pendiente, **cuando** busco un producto en el desplegable y lo agrego con cantidad 3, **entonces** aparece en el pedido y el total se recalcula.
2. **Dado** un producto ya incluido, **cuando** lo agrego de nuevo, **entonces** se actualiza su cantidad en lugar de duplicarlo.
3. **Dado** una cantidad de 0 o un pedido anulado o entregado, **cuando** intento agregar, **entonces** el sistema lo impide.

### Historia 4 — Quitar un producto del pedido (Prioridad: P2) · HU-70

**Como** Cliente, Vendedor o Administrador, **quiero** quitar un producto de un pedido, **para** que solo incluya lo que realmente se necesita.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite que solo incluya lo que realmente se necesita.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `DELETE /api/v1/pedidos/:id/productos/:idProducto` y en la pantalla «Pedidos › Detalle (Quitar producto)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un pedido pendiente o en preparación, **cuando** quito un producto y confirmo, **entonces** se libera su stock separado y se recalcula el total.
2. **Dado** un pedido confirmado con pago, entregado o enviado, **cuando** intento quitar un producto, **entonces** el sistema lo impide explicando la razón.

### Historia 5 — Cambiar el estado del pedido (Prioridad: P1) · HU-71

**Como** Administrador o Vendedor, **quiero** llevar el pedido por sus estados (confirmado, preparando, entregado, enviado), **para** hacer seguimiento a cada pedido en su ciclo.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite hacer seguimiento a cada pedido en su ciclo.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `PATCH /api/v1/pedidos/:id/estado` y en la pantalla «Pedidos › Detalle (selector de estado)», con los datos semilla, verificando los escenarios 1 a 4.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un pedido pendiente, **cuando** lo confirmo, **entonces** el sistema registra la fecha de confirmación y el vencimiento de pago a 24 horas (si no es a crédito) y lo notifica al cliente.
2. **Dado** un pedido confirmado, **cuando** lo paso a preparando y luego a entregado, **entonces** veo el mensaje de confirmación de cada cambio; al entregarse, las unidades separadas se descuentan del stock.
3. **Dado** un pedido con saldo pendiente sin crédito, **cuando** intento marcarlo entregado o enviado, **entonces** el sistema lo impide hasta que esté pagado.
4. **Dado** un pedido que requiere envío, **cuando** lo marco enviado con transportadora y número de guía, **entonces** el cliente recibe la guía por correo.

### Historia 6 — Listar pedidos (Prioridad: P1) · HU-72

**Como** Administrador, Vendedor o Cliente, **quiero** ver los pedidos con su estado, **para** revisarlos y gestionarlos.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite revisarlos y gestionarlos.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/pedidos?page&limit&estado`, `GET /api/v1/clientes/me/pedidos` y en la pantalla «Pedidos (listado); Portal del cliente › Mis pedidos», con los datos semilla, verificando los escenarios 1 a 3.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** pedidos, **cuando** abro Pedidos, **entonces** veo número, cliente, fecha, tipo de pago, total, saldo, estado y vencimiento de pago, en orden descendente, paginados, con textos largos truncados.
2. **Dado** que soy Cliente, **cuando** abro Mis pedidos, **entonces** solo veo los míos.
3. **Dado** que no hay pedidos, **cuando** abro la lista, **entonces** veo «No hay pedidos aún».

### Historia 7 — Buscar pedidos (Prioridad: P2) · HU-73

**Como** Administrador, Vendedor o Cliente, **quiero** buscar pedidos por código, fecha, cliente o total, **para** revisar su información.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite revisar su información.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/pedidos?q&desde&hasta&cliente` y en la pantalla «Pedidos (buscador)», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** el buscador, **cuando** busco por código o fecha sin importar mayúsculas, **entonces** veo los coincidentes o «No se encontraron resultados».

### Historia 8 — Ver el detalle de un pedido (Prioridad: P2) · HU-74

**Como** Administrador, Vendedor o Cliente, **quiero** ver la información completa de un pedido, **para** hacer seguimiento a su estado.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite hacer seguimiento a su estado.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/pedidos/:id` y en la pantalla «Pedidos › Detalle», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un pedido, **cuando** abro su detalle, **entonces** veo cliente, método de pago, fechas de registro, confirmación y vencimiento, productos (nombre, precio, cantidad, subtotal), total, abonos, saldo, estado y datos de envío.

### Historia 9 — Anular un pedido (Prioridad: P1) · HU-75

**Como** Administrador o Vendedor, **quiero** anular un pedido incorrecto, **para** corregir información errónea y liberar la mercancía.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite corregir información errónea y liberar la mercancía.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `PATCH /api/v1/pedidos/:id/anulacion` y en la pantalla «Pedidos › Detalle (Anular)», con los datos semilla, verificando los escenarios 1 a 3.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un pedido no entregado, **cuando** lo anulo con motivo y confirmo, **entonces** su estado pasa a anulado, el stock separado vuelve a la existencia disponible y veo «Se ha anulado correctamente el pedido».
2. **Dado** un pedido con abonos, **cuando** lo anulo, **entonces** los abonos quedan como saldo a favor del cliente o pendientes de devolución.
3. **Dado** un pedido entregado o enviado, **cuando** intento anularlo, **entonces** el sistema lo impide.

### Historia 10 — Generar el PDF de un pedido (Prioridad: P2) · HU-76

**Como** Administrador, Vendedor o Cliente, **quiero** generar el PDF de un pedido, **para** tener un archivo con su información completa.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite tener un archivo con su información completa.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/pedidos/:id/pdf` y en la pantalla «Pedidos › Detalle (PDF)», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un pedido, **cuando** genero el PDF, **entonces** obtengo en menos de 5 segundos un documento de máximo 10 MB con encabezado de la bodega, cliente, productos, total, abonos y saldo.

### Historia 11 — Anular automáticamente los pedidos no pagados en 24 horas (Prioridad: P1) · HU-77

**Como** Administrador, **quiero** que el sistema anule los pedidos confirmados sin pago a las 24 horas, **para** que los productos vuelvan al stock sin control manual.

**Por qué esta prioridad (Why this priority)**: Prioridad Alta en el backlog del proyecto. Aporta valor porque permite que los productos vuelvan al stock sin control manual.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `(tarea programada`, `GET /api/v1/pedidos/por-vencer?horas=2` y en la pantalla «Inicio (alerta de pedidos por vencer)», con los datos semilla, verificando los escenarios 1 a 4.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un pedido confirmado el lunes a las 10:00 sin crédito y con saldo, **cuando** son las 10:00 del martes, **entonces** el proceso lo anula con motivo «Vencido sin pago», devuelve el stock y notifica al cliente.
2. **Dado** un pedido pagado no recogido, **cuando** pasan 24 horas, **entonces** no se anula y queda en bodega.
3. **Dado** un pedido a crédito, **cuando** pasan 24 horas, **entonces** no se anula.
4. **Dado** pedidos por vencer en 2 horas, **cuando** abro el tablero, **entonces** aparecen en la alerta.

### Historia 12 — Registrar el envío por transportadora (Prioridad: P2) · HU-78

**Como** Vendedor, **quiero** registrar el envío de los pedidos de clientes fuera de Medellín, **para** que el cliente reciba su mercancía y pueda rastrearla.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite que el cliente reciba su mercancía y pueda rastrearla.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `PATCH /api/v1/pedidos/:id/envio` y en la pantalla «Pedidos › Detalle (Registrar envío)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un pedido pagado de un cliente de Pereira, **cuando** registro la transportadora «Servientrega», el número de guía y el valor del flete, **entonces** el pedido pasa a enviado y el cliente recibe la guía por correo.
2. **Dado** un pedido con saldo pendiente sin crédito, **cuando** intento registrar el envío, **entonces** el sistema lo impide.

### Historia 13 — Generar el informe de pedidos (Prioridad: P3) · HU-79

**Como** Administrador, **quiero** generar un informe de pedidos por periodo y estado, **para** medir los tiempos de entrega y los pedidos anulados.

**Por qué esta prioridad (Why this priority)**: Prioridad Baja en el backlog del proyecto. Aporta valor porque permite medir los tiempos de entrega y los pedidos anulados.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/reportes/pedidos?desde&hasta&formato` y en la pantalla «Pedidos › Informe», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un periodo, **cuando** genero el informe, **entonces** veo pedidos por estado, total vendido, anulados por vencimiento y tiempo promedio entre confirmación y entrega, exportable a PDF y Excel.

### Casos límite (Edge Cases)

- El cliente hace el pedido desde el celular y otro cliente separa las últimas unidades al mismo tiempo: la segunda transacción recibe 409 con las unidades disponibles.
- Pedido de un cliente fuera de Medellín: queda marcado para envío y solo se despacha después del pago (o con crédito).

## Requerimientos (Requirements) *(obligatorio)*

### Requerimientos funcionales (Functional Requirements)

- **FR-001**: El sistema DEBE registrar pedidos con cliente activo, método de pago, fecha del servidor y productos con cantidad, en estado pendiente por defecto. *(RF-PED-01 · HU-67)*
- **FR-002**: El sistema DEBE aplicar el precio mayorista o detal según el tipo de cliente y separar las unidades en la misma transacción. *(RF-PED-02 · HU-67)*
- **FR-003**: El sistema DEBE validar el cupo disponible para pedidos a crédito. *(RF-PED-03 · HU-67)*
- **FR-004**: El sistema DEBE permitir al Cliente crear pedidos desde el catálogo con su usuario autocompletado, método de pago y productos. *(RF-PED-04 · HU-68)*
- **FR-005**: El sistema DEBE notificar al cliente la confirmación del pedido con el total y el plazo de pago. *(RF-PED-05 · HU-68)*
- **FR-006**: El sistema DEBE agregar productos disponibles a pedidos pendientes o en preparación, actualizando la cantidad si el producto ya está y separando las unidades. *(RF-PED-06 · HU-69)*
- **FR-007**: El sistema DEBE exigir cantidades mayores que cero e impedir cambios en pedidos anulados, entregados o enviados. *(RF-PED-07 · HU-69)*
- **FR-008**: El sistema DEBE quitar productos de pedidos pendientes o en preparación, liberando su stock separado y recalculando el total. *(RF-PED-08 · HU-70)*
- **FR-009**: El sistema DEBE explicar por qué no se puede quitar un producto en los demás estados. *(RF-PED-09 · HU-70)*
- **FR-010**: El sistema DEBE gestionar los estados del pedido (pendiente → confirmado → preparando → entregado o enviado) mostrando el estado actual y confirmando cada cambio. *(RF-PED-10 · HU-71)*
- **FR-011**: El sistema DEBE fijar el vencimiento de pago a 24 horas al confirmar pedidos sin crédito. *(RF-PED-11 · HU-71)*
- **FR-012**: El sistema DEBE impedir entregar o enviar pedidos con saldo pendiente sin crédito y descontar el stock separado al entregar o enviar. *(RF-PED-12 · HU-71)*
- **FR-013**: El sistema DEBE registrar transportadora y número de guía de los pedidos enviados y notificarlos al cliente. *(RF-PED-13 · HU-71)*
- **FR-014**: El sistema DEBE listar los pedidos con número, cliente, fecha, tipo de pago, total, saldo, estado y vencimiento, en orden descendente y paginados. *(RF-PED-14 · HU-72)*
- **FR-015**: El sistema DEBE mostrar al Cliente solo sus pedidos. *(RF-PED-15 · HU-72)*
- **FR-016**: El sistema DEBE buscar pedidos por código, fecha, cliente y total sin distinguir mayúsculas, limitando al Cliente a los suyos. *(RF-PED-16 · HU-73)*
- **FR-017**: El sistema DEBE mostrar el detalle del pedido con cliente, pago, fechas, productos, total, abonos, saldo, estado y envío. *(RF-PED-17 · HU-74)*
- **FR-018**: El sistema DEBE anular pedidos no entregados con confirmación y motivo, devolviendo el stock separado en la misma transacción. *(RF-PED-18 · HU-75)*
- **FR-019**: El sistema DEBE dejar los abonos del pedido anulado como saldo a favor o devolución pendiente. *(RF-PED-19 · HU-75)*
- **FR-020**: El sistema DEBE generar el PDF del pedido en 5 segundos o menos con encabezado, cliente, productos, total, abonos y saldo. *(RF-PED-20 · HU-76)*
- **FR-021**: El sistema DEBE anular automáticamente, cada 5 minutos, los pedidos confirmados sin crédito con saldo pendiente cuyo plazo de 24 horas venció, devolviendo el stock y notificando al cliente. *(RF-PED-21 · HU-77)*
- **FR-022**: El sistema DEBE excluir de la anulación automática los pedidos pagados y los pedidos a crédito. *(RF-PED-22 · HU-77)*
- **FR-023**: El sistema DEBE alertar los pedidos que vencen en las próximas 2 horas. *(RF-PED-23 · HU-77)*
- **FR-024**: El sistema DEBE marcar como envío los pedidos de clientes fuera de Medellín y registrar transportadora, número de guía y valor del flete solo cuando estén pagados o a crédito. *(RF-PED-24 · HU-78)*
- **FR-025**: El sistema DEBE generar el informe de pedidos por periodo con totales por estado, anulados por vencimiento y tiempo promedio de entrega, exportable a PDF y Excel. *(RF-PED-25 · HU-79)*
- **FR-026**: El pedido confirmado reserva existencias 24 horas (`fecha_vencimiento`); al vencer sin pago se anula automáticamente (FR-021) y se libera la reserva; también puede anularse a mano con motivo. El flete lo paga el cliente y se registra en `valor_flete` (ver Clarifications 2026-12-10).

### Requerimientos no funcionales aplicables

Aplican todos los principios de `constitution.md` y los RNF transversales del SRS §5. En particular:

- **RNF-SAF-01**: El sistema no debe permitir vender, separar ni despachar más unidades que la existencia disponible, porque comprometer mercancía inexistente genera pérdidas y reclamos.
- **RNF-SAF-02**: Ninguna anulación (compra, pedido, venta, abono) debe dejar existencias o saldos inconsistentes: el ajuste de inventario y de cartera ocurre en la misma transacción que la anulación.
- **RNF-PRI-02**: Un Cliente solo ve sus pedidos, créditos y abonos; un Vendedor solo los créditos y abonos de sus clientes asignados.
- **RNF-USA-02**: La búsqueda de productos al armar pedidos y ventas debe filtrar mientras se escribe (desde el segundo carácter) y permitir agregar el producto con el teclado.

### Entidades clave (Key Entities)

- **Pedido**: Pedido de un cliente. Atributos: id_pedido, codigo, id_cliente, id_vendedor, metodo_pago, fecha_pedido, fecha_confirmacion, vence_pago_en, subtotal, iva, total, total_abonado, saldo, estado, requiere_envio, transportadora, numero_guia, motivo_anulacion.
- **PedidoDetalle**: Producto del pedido. Atributos: id_detalle, id_pedido, id_producto, cantidad, precio_unitario, subtotal, UNIQUE(id_pedido, id_producto).

## Criterios de éxito (Success Criteria) *(obligatorio)*

### Resultados medibles (Measurable Outcomes)

- **SC-001**: El 100 % de los pedidos sin pago se anula y libera el stock dentro de los 5 minutos siguientes al vencimiento de las 24 horas.
- **SC-002**: Un vendedor registra un pedido de 10 productos en menos de 3 minutos.

## Supuestos (Assumptions)

- Se implementa después de (o junto con) las specs: 005-productos, 008-clientes.
- La autenticación JWT y la autorización por permisos están disponibles (spec de acceso); mientras no lo estén, los endpoints se prueban con un usuario semilla.

## Insumos para `/speckit.plan` (no normativo)

Detalle orientativo para el plan técnico. No reemplaza las decisiones del plan, pero cualquier desviación debe quedar justificada en `plan.md`.

**API REST sugerida** (base `/api/v1`, sobre `{ ok, data, meta, error }`):

| Método | Ruta | Propósito | HU |
|---|---|---|---|
| POST | `/api/v1/pedidos` | Crear un pedido (bodega) | HU-67 |
| POST | `/api/v1/clientes/me/pedidos` | Hacer un pedido como cliente | HU-68 |
| POST | `/api/v1/pedidos/:id/productos` | Agregar productos al pedido | HU-69 |
| DELETE | `/api/v1/pedidos/:id/productos/:idProducto` | Quitar un producto del pedido | HU-70 |
| PATCH | `/api/v1/pedidos/:id/estado` | Cambiar el estado del pedido | HU-71 |
| GET | `/api/v1/pedidos?page&limit&estado` | Listar pedidos | HU-72 |
| GET | `/api/v1/clientes/me/pedidos` | Listar o consultar pedidos | HU-72 |
| GET | `/api/v1/pedidos?q&desde&hasta&cliente` | Buscar pedidos | HU-73 |
| GET | `/api/v1/pedidos/:id` | Ver el detalle de un pedido | HU-74 |
| PATCH | `/api/v1/pedidos/:id/anulacion` | Anular un pedido | HU-75 |
| GET | `/api/v1/pedidos/:id/pdf` | Generar el PDF de un pedido | HU-76 |
| (tarea | `programada` | cada 5 minutos) | HU-77 |
| GET | `/api/v1/pedidos/por-vencer?horas=2` | Listar o consultar por vencer | HU-77 |
| PATCH | `/api/v1/pedidos/:id/envio` | Registrar el envío por transportadora | HU-78 |
| GET | `/api/v1/reportes/pedidos?desde&hasta&formato` | Generar el informe de pedidos | HU-79 |

**Pantallas (frontend vanilla):**

- Pedidos › Nuevo pedido — HU-67
- Portal del cliente › Catálogo › Mi pedido — HU-68
- Pedidos › Detalle (Agregar producto) — HU-69
- Pedidos › Detalle (Quitar producto) — HU-70
- Pedidos › Detalle (selector de estado) — HU-71
- Pedidos (listado); Portal del cliente › Mis pedidos — HU-72
- Pedidos (buscador) — HU-73
- Pedidos › Detalle — HU-74
- Pedidos › Detalle (Anular) — HU-75
- Pedidos › Detalle (PDF) — HU-76
- Inicio (alerta de pedidos por vencer) — HU-77
- Pedidos › Detalle (Registrar envío) — HU-78
- Pedidos › Informe — HU-79

**Modelo de datos (lógico):**

*Pedido*

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_pedido | INT | PK |
| codigo | VARCHAR(20) | único |
| id_cliente | INT | FK, activo |
| id_vendedor | INT | FK, opcional |
| metodo_pago | ENUM('efectivo','transferencia','credito') |  |
| fecha_pedido | DATETIME | del servidor |
| fecha_confirmacion | DATETIME |  |
| vence_pago_en | DATETIME | confirmación + 24 h (sin crédito) |
| subtotal | DECIMAL(14,2) |  |
| iva | DECIMAL(14,2) |  |
| total | DECIMAL(14,2) | > 0 |
| total_abonado | DECIMAL(14,2) |  |
| saldo | DECIMAL(14,2) |  |
| estado | ENUM('pendiente','confirmado','preparando','entregado','enviado','anulado') |  |
| requiere_envio | BOOLEAN |  |
| transportadora | VARCHAR(60) |  |
| numero_guia | VARCHAR(40) |  |
| motivo_anulacion | VARCHAR(200) |  |

*PedidoDetalle*

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_detalle | INT | PK |
| id_pedido | INT | FK |
| id_producto | INT | FK |
| cantidad | INT | > 0 |
| precio_unitario | DECIMAL(12,2) | según tipo de cliente |
| subtotal | DECIMAL(14,2) |  |
| UNIQUE(id_pedido, id_producto) |  |  |

**Reglas de negocio:**

- **RN-14**: Al crear el pedido los productos se separan (stock reservado); un producto repetido actualiza la cantidad; no se separan más unidades que las disponibles.
- **RN-15**: Un pedido confirmado de un cliente sin crédito que no se paga en 24 horas se anula automáticamente y los productos vuelven al stock; si el cliente pagó pero no recogió, el pedido se conserva en bodega.
- **RN-16**: Solo se agregan o quitan productos en pedidos pendientes o en preparación; no en confirmados con pago, entregados, enviados ni anulados.
- **RN-17**: Los pedidos a crédito suman su total al saldo del crédito del cliente y no tienen vencimiento de 24 horas.

**Validaciones de campos por historia:**

- HU-67: id_cliente (activo); metodo_pago (efectivo | transferencia | crédito); productos (≥1): cantidad (entero > 0, ≤ disponible)

## Pantallas (UI) — Frontend *(Atomic Design, vanilla)*

| Vista | Archivo | Roles |
|-------|---------|-------|
| Pedidos | `FRONTEND/src/pages/pedidos/pedidos.html` | Administrador, Vendedor (todos o los asignados), Cliente (los suyos) |

**Endpoints consumidos** (solo desde `FRONTEND/src/services/*.js`): `GET /pedidos`, `GET /clientes/me/pedidos`, `POST /pedidos`, `POST /clientes/me/pedidos`, `GET /pedidos/:id`, `PATCH /pedidos/:id/estado`, `PATCH /pedidos/:id/envio`, `PATCH /pedidos/:id/anulacion`, `GET /pedidos/:id/pdf`, `GET /pedidos/por-vencer`, `POST /pedidos/:id/venta`, `GET /catalogo`, `GET /productos`, `GET /clientes`.

**Componentes**: tabla-datos (pedidos, por vencer, detalle), barra-filtros, formulario-entidad (pedido con líneas y precio por línea, estado, envío), ficha-entidad, dialogo.

**Interacciones**:
- Las acciones de cada fila dependen del estado (estado, envío, cotizar, vender, anular).
- «Cotizar flete» abre la vista de envíos con `?pedido=`; «Abonar» (Cliente) abre créditos y abonos con el pedido.
- «Convertir en venta» llama a `POST /pedidos/:id/venta` tras confirmar.

**Estados de pantalla**: cargando (bloque `data-estado="cargando"`), vacío, error (mensaje y código de la API) y datos; paginación con `meta.page/limit/total`.

**Errores**: 401 → cierre de sesión y redirección a `login.html?motivo=sesion-expirada`; 403 → alerta «No tiene permisos…» o bloque 403 si el rol no puede ver la vista; 422 → error junto a cada campo (`details[].campo`) y alerta del formulario; 404/409 → alerta con el mensaje y el código de la API; 5xx → alerta con el código.

**Pruebas de UI**: checklist en `FRONTEND/docs/pruebas-ui.md` (éxito, error, responsive) y capturas en `FRONTEND/docs/capturas/`.

## Trazabilidad

| Historia spec | HU | RF | Excel |
|---|---|---|---|
| 1 | HU-67 | RF-PED-01, RF-PED-02, RF-PED-03 | HU_97, HU_120 |
| 2 | HU-68 | RF-PED-04, RF-PED-05 | HU_111 |
| 3 | HU-69 | RF-PED-06, RF-PED-07 | HU_100, HU_110, HU_124 |
| 4 | HU-70 | RF-PED-08, RF-PED-09 | HU_114 |
| 5 | HU-71 | RF-PED-10, RF-PED-11, RF-PED-12, RF-PED-13 | HU_101, HU_123 |
| 6 | HU-72 | RF-PED-14, RF-PED-15 | HU_95, HU_121, HU_109 |
| 7 | HU-73 | RF-PED-16 | HU_96, HU_122, HU_109 |
| 8 | HU-74 | RF-PED-17 | HU_99, HU_112, HU_125 |
| 9 | HU-75 | RF-PED-18, RF-PED-19 | HU_98, HU_127 |
| 10 | HU-76 | RF-PED-20 | HU_102, HU_113, HU_126 |
| 11 | HU-77 | RF-PED-21, RF-PED-22, RF-PED-23 | Inferida (ficha) |
| 12 | HU-78 | RF-PED-24 | Inferida (ficha) |
| 13 | HU-79 | RF-PED-25 | Inferida (ficha) |

