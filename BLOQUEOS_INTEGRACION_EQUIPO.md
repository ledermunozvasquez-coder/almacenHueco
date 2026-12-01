# Bloqueos para la integración del backend — Almacén El Hueco

**Propósito:** reunir las solicitudes de contrato y decisiones necesarias para integrar los módulos 003, 005, 008 y 009–012.

Este documento organiza hallazgos de las Specs, el plan del módulo 009, `CAMBIOS.md`, el SQL oficial y la propuesta de migraciones. No aprueba reglas de negocio, no sustituye esas fuentes y no autoriza ejecutar migraciones. Cuando una fuente no define un dato, se solicita al responsable o al equipo que lo defina; no se propone un valor por inferencia.

## 1. SOLICITUDES AL RESPONSABLE DEL MÓDULO 003

### Payload JWT

- **Problema existente:** el middleware local espera los claims `id`, `correo`, `rol` y `permisos`, y expone la identidad como `req.usuario`. La Spec 003 no concreta la estructura del payload y no hay un emisor de tokens del módulo 003 integrado en la aplicación. El plan de 009 requiere `authenticateToken`, `requirePermission` y `req.usuario`.
- **Información que necesitamos:** esquema de claims emitidos y correspondencia exacta con `req.usuario`, incluidos los datos que permiten identificar el rol Administrador para RN-24.
- **Módulos afectados:** 009, 010, 011 y 012; 003 como proveedor de autenticación.
- **Debe entregar el responsable:** contrato versionado del payload y de la identidad disponible en las solicitudes protegidas, compatible con [auth.js](./backend/src/middlewares/auth.js) y [pedidos/plan.md](./009-pedidos/plan.md). La estructura debe quedar definida por el responsable, no inferida desde el middleware.

### Expiración e invalidación de tokens

- **Problema existente:** la [Spec 003](./003-gestion-acceso/spec.md) establece que el JWT expira a las 8 horas y que cerrar sesión lo invalida en el servidor. No se encontró una implementación de 003 que permita verificar ese ciclo de vida junto con las rutas actuales.
- **Información que necesitamos:** cómo se refleja la expiración y la invalidación en las solicitudes protegidas, qué comportamiento se espera tras logout y cómo se verifica la invalidez de una sesión.
- **Módulos afectados:** 003 y todas las rutas protegidas de 009–012.
- **Debe entregar el responsable:** contrato de expiración e invalidación, incluyendo el comportamiento esperado de `authenticateToken` cuando un token está vencido o invalidado, y pruebas de aceptación para login, solicitudes protegidas y logout.

### Catálogo y correspondencia de permisos

- **Problema existente:** las rutas usan claves como `pedidos_crear`, `pedidos_editar_estado`, `pedidos_anular`, `creditos_crear`, `creditos_anular`, `abonos_registrar`, `ventas_crear`, `ventas_anular` e `indicadores_ver`. El middleware compara esas claves con `req.usuario.permisos`. El SQL semilla contiene nombres descriptivos de permisos, sin una correspondencia documentada con esas claves. Los indicadores, además, deben conservar el acceso exclusivo del Administrador por RN-24.
- **Información que necesitamos:** catálogo oficial de permisos, nombres/identificadores persistidos, equivalencia con las claves requeridas por cada ruta y la forma de representar los permisos efectivos del Administrador.
- **Módulos afectados:** 003, 009, 010, 011 y 012.
- **Debe entregar el responsable:** tabla de correspondencia entre permisos definidos por 003 y las claves de rutas existentes, más pruebas que demuestren acceso permitido/denegado y el control adicional de rol para los indicadores. No agregar permisos nuevos sin acordar su identidad en el catálogo oficial.

## 2. SOLICITUDES AL RESPONSABLE DEL MÓDULO 005

### Contrato de consulta de productos

- **Problema existente:** el [plan de 009](./009-pedidos/plan.md) depende de consultar productos y su detalle, pero no existe una implementación 005 integrada. Los módulos 009 y 011 consultan directamente las tablas del producto e inventario, sin consumir un contrato de 005.
- **Información que necesitamos:** campos y parámetros que devuelve la consulta para que los módulos consumidores identifiquen producto, estado, tipo de cliente aplicable, precios, existencia física, reservas y existencia disponible; también cómo se informa un producto inexistente o inactivo.
- **Módulos afectados:** 005, 009 y 011; 012 depende de las mismas fuentes al calcular indicadores.
- **Debe entregar el responsable:** contrato de consulta consistente con la [Spec 005](./005-productos/spec.md), incluyendo las respuestas y validaciones que los consumidores pueden utilizar. No se debe suponer una firma de servicio que todavía no existe.

### Precio según tipo de cliente

- **Problema existente:** la Spec 005 establece precios mayorista/detal calculados con márgenes configurados y precio según tipo de cliente. Los servicios de 009/011 no tienen una integración confirmada con un cálculo de 005 y reciben datos de precio desde sus solicitudes. La regla de redondeo y la posibilidad de fijar manualmente el precio siguen marcadas como aclaración pendiente en la Spec.
- **Información que necesitamos:** cómo invocan 009 y 011 el precio vigente de un producto para un cliente mayorista o detal, de dónde se obtiene el tipo de cliente y qué comportamiento se debe aplicar mientras siga pendiente la aclaración de redondeo/precio manual.
- **Módulos afectados:** 005, 008, 009, 011 y, por el análisis de costos, 012.
- **Debe entregar el responsable:** contrato de consulta/cálculo de precio que respete las reglas ya aprobadas de la Spec y explicite cualquier aspecto que requiere aprobación; no introducir una regla distinta para resolver lo pendiente.

### Stock físico y disponible

- **Problema existente:** [CAMBIOS.md](./backend/database/CAMBIOS.md) fija `Inventario.cantidad` como fuente de existencia física, `Producto.stock_reservado` como unidades reservadas y la disponibilidad como la diferencia entre ambos. La Spec 005 modela `Producto.stock`, lo que no coincide con esa estructura física y no debe traducirse en una columna duplicada.
- **Información que necesitamos:** cómo presenta 005 los nombres físicos/lógicos en su contrato y cómo garantiza que el stock disponible no sea negativo. También se necesita confirmar que consultas y operaciones usan la relación existente entre Producto e Inventario.
- **Módulos afectados:** 005, 009, 011 y 012.
- **Debe entregar el responsable:** descripción de la fuente física de verdad y el mapeo del contrato de 005 a `Inventario.cantidad` y `Producto.stock_reservado`, conforme a CAMBIOS; no agregar una segunda columna de stock.

### Reservas de inventario

- **Problema existente:** 009 debe reservar/liberar unidades en los flujos de pedido, y 011 debe evitar descontar dos veces el inventario al convertir un pedido en venta. `V005_001` está bloqueada hasta definir el mapeo de estados históricos y conciliar las reservas con existencias.
- **Información que necesitamos:** qué operaciones de reserva y liberación proporciona 005, qué validaciones y límites aplican y cómo se coordina el cambio con la transacción de pedido/venta. También se requiere el criterio aprobado para calcular las reservas iniciales de pedidos existentes.
- **Módulos afectados:** 005, 009 y 011; las existencias calculadas de 012 dependen de que la reserva sea consistente.
- **Debe entregar el responsable:** contrato de las operaciones de reserva/liberación y pruebas transaccionales que cubran creación, cambios de estado, anulación y conversión a venta. El equipo debe aprobar el tratamiento histórico antes de aplicar `V005_001` o habilitar el código que depende de ella.

### Registro de movimientos

- **Problema existente:** la Spec 005 describe movimientos con producto, tipo, cantidad, stock resultante, documento, usuario, fecha y observación. El esquema físico usa `Movimiento_Inventario` y sus propias columnas, y no contiene todos los atributos lógicos descritos por la Spec. Los módulos 009/011 escriben movimientos directamente.
- **Información que necesitamos:** correspondencia entre los atributos del kardex lógico y la tabla existente, tipos de movimiento válidos y la operación que registra el movimiento junto con el cambio de inventario.
- **Módulos afectados:** 005, 009 y 011; los informes de inventario y los indicadores que dependan de movimientos.
- **Debe entregar el responsable:** contrato y mapeo documental de registro/consulta de movimientos contra el esquema físico vigente, además de pruebas de trazabilidad y atomicidad. No agregar campos o valores de movimiento por inferencia.

## 3. SOLICITUDES AL RESPONSABLE DEL MÓDULO 008

### Relación Usuario–Cliente

- **Problema existente:** la [Spec 008](./008-clientes/spec.md) incluye `id_usuario` opcional para Cliente. Esa columna no existe en el SQL oficial ni está registrada como migración completa en CAMBIOS. La Spec 003 también contempla vincular una cuenta nueva con una ficha de cliente existente que no tenga usuario.
- **Información que necesitamos:** cómo se representa y mantiene la relación entre el identificador de usuario autenticado y la ficha de cliente, incluyendo registro de cliente y vinculación de fichas existentes.
- **Módulos afectados:** 008, 003, 009 y 010; afecta el acceso de clientes autenticados a pedidos, créditos y abonos propios.
- **Debe entregar el responsable:** contrato de relación/consulta y reglas documentadas de asociación de cuenta y ficha, junto con la definición física que corresponda para revisión. No asumir que `Usuario.id` es igual a `Clientes.id`.

### Consulta del cliente autenticado

- **Problema existente:** 009 requiere las rutas `/api/v1/clientes/me/pedidos` para pedidos propios, y 010 necesita limitar las consultas “Mis créditos/abonos” al cliente correspondiente. Sin una relación Usuario–Cliente ni una consulta de 008, esas rutas no pueden determinar de forma fiable la titularidad; algunas operaciones relacionadas están en 501.
- **Información que necesitamos:** cómo obtener la ficha asociada a la identidad autenticada, qué respuesta se devuelve si no existe asociación y qué campos puede consumir cada módulo.
- **Módulos afectados:** 008, 009 y 010; 003 provee la identidad autenticada.
- **Debe entregar el responsable:** contrato de consulta del cliente asociado al usuario, con pruebas de cliente vinculado, cliente no vinculado y acceso a datos de otro cliente denegado. No exponer ni aceptar el identificador de cliente como sustituto de la verificación de titularidad.

### Ciudad del cliente

- **Problema existente:** la Spec 008 incluye ciudad y 009 necesita determinar si un pedido requiere envío. CAMBIOS relaciona `requiere_envio` con clientes fuera de Medellín, pero la ciudad no está en el esquema físico actual y `V009_002` sigue bloqueada hasta confirmar el contrato físico y el tratamiento de pedidos históricos.
- **Información que necesitamos:** atributo físico y formato de ciudad, fuente autoritativa para pedidos nuevos y forma de interpretar la información histórica antes de asignar el valor predeterminado de envío.
- **Módulos afectados:** 008 y 009; 012 solo si los reportes incorporan datos de envío.
- **Debe entregar el responsable:** contrato físico de ciudad y su validación para clientes; el equipo debe acordar el tratamiento de pedidos históricos antes de desbloquear `V009_002`. No inferir el envío a partir de datos ausentes.

### Vendedor asignado

- **Problema existente:** CAMBIOS documenta `Clientes.id_vendedor_asignado` como `INT NULL` con referencia a `Usuario(id)`, pero requiere coordinación con 008. 010 necesita esa asignación para restringir créditos y abonos; la propuesta `V008_001` requiere ajustes y no autoriza asignar vendedores históricos sin regla aprobada.
- **Información que necesitamos:** contrato de lectura/actualización de la asignación y criterio para clientes existentes que actualmente no tienen una asignación registrada.
- **Módulos afectados:** 008 y 010; 009 puede necesitarlo en listados/operaciones de vendedor.
- **Debe entregar el responsable:** confirmar el comportamiento de asignación y la integración con la columna documentada, dejando los registros históricos sin asignar si no hay una decisión aprobada. Coordinar con el equipo la migración y su validación antes de que 010 dependa de ella.

### Tratamiento de clientes históricos

- **Problema existente:** la Spec 003 prevé vincular una cuenta de cliente con una ficha existente cuando el documento ya está registrado y la ficha no tiene usuario. La Spec 008 incluye datos de cliente, pero no hay implementación integrada ni procedimiento acordado para resolver esas coincidencias.
- **Información que necesitamos:** reglas de identificación y verificación de coincidencias, tratamiento de datos incompletos o duplicados y qué hacer cuando la ficha existente ya tenga una cuenta asociada.
- **Módulos afectados:** 003 y 008; también 009/010 para titularidad y acceso a datos históricos.
- **Debe entregar el responsable:** flujo documentado y casos de prueba para vinculación y conflictos. No consolidar, reasignar ni modificar registros históricos sin aprobación y validación de datos.

## 4. DECISIONES QUE DEBE APROBAR EL EQUIPO

### Estados oficiales de ventas

- **Problema existente:** el SQL oficial define `Ventas.estado` con valores documentados `ACTIVA/ANULADA`; el código de 011 maneja `en_proceso/confirmada/anulada` y 012 cuenta `CONFIRMADA`. CAMBIOS indica no agregar otro estado por inferencia.
- **Información que necesitamos:** vocabulario oficial de estados, transiciones admitidas, relación con pagos/confirmación y tratamiento de ventas históricas para que el indicador identifique correctamente las ventas contabilizables.
- **Módulos afectados:** 011 y 012; también 009 al convertir pedidos en ventas y 005 por los movimientos de inventario.
- **Debe decidir el equipo:** estados y transiciones oficiales y su aplicación a datos históricos. No cambiar el SQL ni los filtros de indicadores hasta aprobar esa decisión.

### Estados de compras y anulaciones

- **Problema existente:** la Spec 007 define compras `registrada/anulada` y contempla anular una compra ajustando existencias. La tabla física `Compras` no tiene columna de estado, por lo que 012 no puede excluir compras anuladas.
- **Información que necesitamos:** representación física aprobada del estado, información necesaria para auditar una anulación y tratamiento de compras históricas; CAMBIOS no define una migración completa para estos datos.
- **Módulos afectados:** 007, 005 y 012.
- **Debe decidir el equipo:** cómo registrar e identificar compras anuladas y cómo tratar el historial. El responsable de 007 debe actualizar/documentar su contrato y CAMBIOS antes de proponer o aplicar un cambio de esquema.

### Compatibilidad de abonos con el SQL

- **Problema existente:** el SQL oficial define `Abonos.Credito_id` y `Abonos.Metodos_de_pago_id` como `NOT NULL`. El repositorio de 010 utiliza además `metodo_pago`, que no está en el SQL ni en CAMBIOS, y en algunos flujos puede enviar nulos a las columnas obligatorias. CAMBIOS documenta `monto` como campo existente y agrega campos como `id_pedido`, `id_cliente` y estado.
- **Información que necesitamos:** relación que debe tener un abono con crédito y/o pedido, método de pago persistido y comportamiento cuando un campo requerido no corresponde al flujo. También hay que reconciliar nombres del contrato (`valor`/`monto`) con las columnas físicas.
- **Módulos afectados:** 010 y 009; 011 comparte los medios de pago y sus referencias físicas.
- **Debe decidir el equipo:** contrato de datos de abonos compatible con el esquema aprobado y las columnas requeridas, además de cualquier cambio físico necesario. No crear `Abonos.metodo_pago` ni cambiar nulabilidad sin aprobación.

### Método de cálculo del costo histórico

- **Problema existente:** 012 utiliza el costo actual del producto como referencia de costo vendido, lo que no demuestra el costo histórico de las unidades de una venta. CAMBIOS contempla `Detalle_Venta.costo_unitario`, pero no define cómo asignar ni recuperar ese costo para ventas existentes.
- **Información que necesitamos:** método oficial para fijar el costo asociado a cada unidad vendida, momento de captura y tratamiento de registros históricos sin ese dato.
- **Módulos afectados:** 005, 007, 011 y 012.
- **Debe decidir el equipo:** método de costo histórico y backfill permitido, si corresponde. El responsable de 011 debe documentar cómo se conserva el costo en cada venta conforme a la decisión; no usar el precio actual como sustituto histórico sin aprobación.

### Fórmula de rotación de inventario

- **Problema existente:** HU-105 contempla rotación, pero no hay una definición aprobada de existencia promedio ni de la fórmula completa; el indicador actual devuelve rotación `null`.
- **Información que necesitamos:** periodo del cálculo, definición de numerador y denominador, fuente de las existencias y tratamiento de periodos sin existencia o sin ventas.
- **Módulos afectados:** 012 y 005; las compras/ventas y sus movimientos pueden ser fuentes de datos.
- **Debe decidir el equipo:** fórmula y semántica de la métrica antes de implementar o presentar un valor calculado. El responsable de 012 debe reflejar la definición aprobada y sus casos límite; no asumir una fórmula de promedio.

### Campos y migraciones pendientes

- **Problema existente:** [CAMBIOS.md](./backend/database/CAMBIOS.md) documenta cambios físicos para varios módulos, pero no todas las columnas tienen nulabilidad/backfill definidos. [PLAN_MIGRACIONES_PROPUESTAS.md](./PLAN_MIGRACIONES_PROPUESTAS.md) clasifica `V005_001` y `V009_002` como bloqueadas; `V009_001` y `V009_003` como aprobables condicionadas; `V008_001`, `V010_001` y `V011_001` requieren ajustes. El vínculo `Clientes.id_usuario` y el estado de Compras no están definidos como migraciones completas en CAMBIOS.
- **Información que necesitamos:** esquema real instalado, lista acordada de campos, nulabilidad, valores predeterminados, restricciones, validaciones de datos existentes y orden de despliegue. Para pedidos y reservas se requiere además el tratamiento histórico señalado en el plan.
- **Módulos afectados:** 005, 008, 009, 010, 011 y 012.
- **Debe decidir/entregar el equipo:** aprobar cada migración con sus precondiciones y validaciones, resolver expresamente los bloqueos y confirmar la compatibilidad con el SQL oficial antes de ejecutarla. Entre los campos documentados están `Producto.stock_reservado`; campos de `Pedidos`; `Clientes.id_vendedor_asignado`; `Ventas.subtotal`, `iva`, `id_vendedor` e `id_pedido`; `Detalle_Venta.costo_unitario`; y campos de `Credito`/`Abonos`. La propuesta existente conserva las validaciones y condiciones de cada migración; este documento no las reemplaza ni las aplica.
