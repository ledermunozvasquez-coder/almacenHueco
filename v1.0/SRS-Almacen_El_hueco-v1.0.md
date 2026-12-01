## 1. Introducción

### 1.1 Propósito
Define el comportamiento funcional y las restricciones no funcionales del **Sistema de Gestión de Inventario, Compras y Ventas** para el almacén de ropa "El Hueco" (venta al por mayor y al detal). Cubre: configuración de roles/permisos, usuarios, categorías y productos, proveedores, compras, clientes, ventas, créditos/abonos y pedidos. Versión 1.0.

### 1.2 Convenciones del documento
- `RF-<CAR>-##` funcional; `RNF-<CAT>-##` no funcional (`REN` rendimiento, `SEG` seguridad, `PRI` privacidad, `SAF` safety, `USA` usabilidad, `CAL` calidad, `TEC` tecnológica); `RN-##` regla de negocio.
- Prioridad Alta/Media/Baja según el criterio de "qué pasa si no está en la primera entrega" (ver `calidad-requerimientos.md`).
- "Debe" es obligación vinculante.

### 1.3 Audiencia objetivo y sugerencias de lectura
- Desarrollo: secciones 3-5. QA: sección 4 (verificación) y `historias-usuario-Almacen_El_hueco.md`. Dueña del negocio: secciones 1-2. Evaluadores SENA: sección 4 y Apéndice C.

### 1.4 Alcance del producto
Aplicación web que reemplaza la gestión manual actual (control de existencias en papel, pedidos por WhatsApp, ventas de contado y a crédito sin sistema) por una plataforma que centraliza inventario, compras a proveedores, ventas al detal y al por mayor (con crédito/cartera y abonos), y reportes de desempeño.

**Fuera de alcance v1.0:** integración directa con el chat de WhatsApp de proveedores/clientes (se mantiene como canal externo de contacto, no de datos); logística de envío por transportadora (solo se registra que el pedido se envía); recomendaciones automáticas de restock.

### 1.5 Referencias
- Ficha de Proyecto — `Ficha Proyecto/Proyecto almacen hueco tecnico.docx`.
- Casos de uso — `Casos de Uso y Documentación CU/CasosUso-V1.docx`.
- Matriz de Historias de Usuario — `Matriz Historias de Usuario/Matriz Historias de Usuario proyecto May0 22.xlsx`.
- Diagrama entidad-relación — `Base de Datos/Bases de datos Proyecto Sena.png`.
- Wireframes ("FashionLab") — `Wireframe/tienda de ropa.pdf`.
- Ley 1581 de 2012 (Colombia) — Habeas Data.

## 2. Descripción general

### 2.1 Perspectiva del producto
Producto nuevo autocontenido con dos frentes: una **tienda pública** para clientes (catálogo, carrito, checkout) y un **panel administrativo** (back-office) para la dueña y su equipo de ventas. Reemplaza procesos 100% manuales; no hay sistema previo que reemplazar.

### 2.2 Funciones del producto
- Configuración de roles y permisos.
- Gestión de usuarios (Administrador, Vendedor) y control de acceso.
- Categorías y catálogo de productos con control de existencias.
- Gestión de proveedores y compras (incluye anulación).
- Gestión de clientes, ventas y comprobantes.
- Créditos (cartera) y abonos para clientes mayoristas.
- Gestión de pedidos con generación de PDF.

### 2.3 Clases de usuario y características

| Clase | Descripción | Frecuencia | Privilegios | Importancia |
|---|---|---|---|---|
| Administrador (dueña) | Gestiona todo el negocio | Diaria | Acceso total | Alta |
| Vendedor | Atiende ventas, compras y pedidos en bodega | Diaria | Sin gestión de roles/usuarios ni eliminar registros | Alta |
| Cliente mayorista/detal | Compra productos, puede tener crédito | Frecuente/ocasional | Ver catálogo, comprar, ver sus créditos | Media |

### 2.4 Ambiente de operación
Aplicación web responsive (catálogo público + panel administrativo), navegadores modernos, escritorio y móvil. Base de datos relacional (14 tablas, ver 2.5).

### 2.5 Restricciones de diseño e implementación
- `RNF-TEC-01` — El modelo de datos debe implementarse sobre el esquema ya definido: `Permissions`, `Roles_has_Permissions`, `Roles`, `Usuarios`, `Clients`, `Credit`, `Fertilizers` (tabla de abonos — nombre heredado del archivo fuente, representa pagos a crédito), `Sales`, `Sale_detail`, `Statuses`, `Products`, `Category`, `Shopping`, `Shopping_detail`, `Supplier`.
- `RNF-TEC-02` — La interfaz debe seguir el diseño ya validado en los wireframes ("FashionLab"): catálogo público + panel con sidebar (Dashboard, Roles, Usuarios, Productos, Proveedores, Compras, Clientes, Pedidos, Créditos, Ventas).

### 2.6 Documentación de usuario
Manual de usuario (Administrador, Vendedor, Cliente) y manual técnico, entregados en PDF/Word.

### 2.7 Supuestos y dependencias
- **Supuesto:** el margen de ganancia (20% mayorista, 25% detal) se aplica sobre el costo de compra registrado; requiere que `RF-PRD` registre el costo de adquisición además del precio de venta. Ver TBD-01.
- **Supuesto:** el "plan separe" (24 horas) descrito en la ficha se modela como un estado temporal del pedido/venta con expiración automática. Ver TBD-02.
- **Dependencia:** envío de notificaciones (confirmación de pedido, aviso de stock mínimo) depende de un proveedor de correo transaccional — TBD-03.

## 3. Requerimientos de interfaz externa

### 3.1 Interfaces de usuario
Dos experiencias: (a) tienda pública con navegación Inicio/Productos/Iniciar Sesión/Buscar, carrito y checkout; (b) panel administrativo con sidebar fijo y patrón de listado + formulario + detalle consistente en todos los módulos, según wireframes. Mensajes de error junto al campo; confirmaciones de éxito/error explícitas en cada acción (crear cuenta, iniciar sesión, recuperar contraseña).

### 3.2 Interfaces de hardware
No aplica: no hay hardware especializado más allá del equipo cliente estándar.

### 3.3 Interfaces de software
- Motor de base de datos relacional (esquema de 14 tablas).
- Servicio de correo transaccional para confirmaciones y alertas de stock — TBD-03.
- Pasarela de pago o registro manual de "Efectivo"/"Transferencia" (los wireframes solo muestran Efectivo en v1; tarjeta queda TBD-04).

### 3.4 Interfaces de comunicaciones
HTTP/HTTPS con TLS 1.2+ (`RNF-SEG-01`). Notificaciones por correo electrónico para confirmaciones y alertas de inventario mínimo.

## 4. Características del sistema

Códigos: `ROL` Roles, `PER` Permisos, `USR` Usuarios, `ACC` Acceso, `CAT` Categorías de Producto, `PRD` Productos, `PRO` Proveedores, `COM` Compras, `CLI` Clientes, `VEN` Ventas, `CRE` Créditos y Abonos, `PED` Pedidos.

### 4.1 Configuración: Roles y Permisos
**4.1.1** Prioridad Alta.

**4.1.3 Requerimientos funcionales**

| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RF-PER-01 | El sistema debe listar los permisos de un rol con nombre, descripción y estado. | Media | HU_01 | Prueba funcional |
| RF-PER-02 | El sistema debe permitir al Administrador asociar y remover permisos de un rol. | Alta | HU_02, HU_03 | Prueba funcional |
| RF-ROL-01 | El sistema debe permitir al Administrador crear, editar, buscar, listar, ver detalle, eliminar y cambiar el estado de un rol. | Alta | HU_06-12 | Prueba funcional |
| RF-ROL-02 | Cuando se intente eliminar un rol con usuarios activos asignados, el sistema debe rechazar la operación e informar el motivo. | Alta | Buena práctica — camino infeliz | Prueba funcional |

### 4.2 Usuarios y Acceso
**4.2.3 Requerimientos funcionales**

| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RF-USR-01 | El sistema debe permitir al Administrador crear, listar, buscar, editar, ver detalle, eliminar y cambiar estado de usuarios. | Alta | HU_15-21 | Prueba funcional |
| RF-USR-02 | El sistema debe permitir a un Vendedor editar y visualizar únicamente su propia información de usuario. | Alta | HU_13, HU_14 | Prueba funcional |
| RF-ACC-01 | El sistema debe permitir iniciar sesión, cerrar sesión, recuperar y restablecer contraseña. | Alta | HU_22-25 | Prueba funcional |
| RF-ACC-02 | Cuando las credenciales sean inválidas, el sistema debe rechazar el acceso con un mensaje genérico. | Alta | Buena práctica | Prueba funcional |

### 4.3 Categorías y Productos
**4.3.3 Requerimientos funcionales**

| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RF-CAT-01 | El sistema debe permitir crear, listar, buscar, ver detalle, editar, eliminar y cambiar el estado de una categoría de producto. | Alta | HU_26-32 | Prueba funcional |
| RF-PRD-01 | El sistema debe permitir al Administrador y al Vendedor crear un producto con nombre, categoría, stock, precio unitario y stock mínimo. | Alta | HU_33, HU_40 | Prueba funcional |
| RF-PRD-02 | El sistema debe permitir editar, cambiar estado, listar, buscar, ver detalle y eliminar un producto. | Alta | HU_34-39, HU_41-46 | Prueba funcional |
| RF-PRD-03 | Cuando el stock de un producto llegue al stock mínimo configurado, el sistema debe generar una alerta visible en el panel. | Media | Alcance — control de existencias | Prueba funcional |

### 4.4 Proveedores
**4.4.3 Requerimientos funcionales**

| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RF-PRO-01 | El sistema debe permitir al Administrador registrar, modificar, eliminar y cambiar el estado de un proveedor. | Alta | HU_47-53 | Prueba funcional |
| RF-PRO-02 | El sistema debe permitir al Vendedor listar, buscar y ver el detalle de proveedores, sin editarlos. | Media | HU_54-56 | Prueba funcional |

### 4.5 Compras
**4.5.3 Requerimientos funcionales**

| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RF-COM-01 | El sistema debe permitir al Administrador crear una compra asociada a un proveedor y agregarle uno o más productos con cantidad y precio unitario. | Alta | HU_60, HU_61 | Prueba funcional |
| RF-COM-02 | El sistema debe permitir anular una compra, eliminar un producto asociado antes de confirmarla, y generar un PDF de la compra. | Alta | HU_59, HU_63, HU_64 | Prueba funcional |
| RF-COM-03 | El sistema debe permitir listar, buscar y ver el detalle de compras al Administrador y al Vendedor (el Vendedor sin poder anular). | Media | HU_57-58, HU_65-68 | Prueba funcional |
| RF-COM-04 | Cuando se confirme una compra, el sistema debe incrementar automáticamente el stock de cada producto según la cantidad comprada. | Alta | Regla de negocio — control de existencias | Prueba funcional |

### 4.6 Clientes
**4.6.3 Requerimientos funcionales**

| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RF-CLI-01 | El sistema debe permitir crear, buscar, listar, ver detalle, eliminar y cambiar el estado de un cliente, clasificándolo como mayorista o al detal. | Alta | HU_69-75 | Prueba funcional |

### 4.7 Ventas
**4.7.3 Requerimientos funcionales**

| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RF-VEN-01 | El sistema debe permitir crear una venta asociada a un cliente, agregando productos con cantidad y precio, y aplicando el margen correspondiente (20% mayorista / 25% detal). | Alta | HU_81, RN-01 | Prueba funcional |
| RF-VEN-02 | El sistema debe generar un comprobante digital descargable tras confirmar la venta. | Alta | HU_81 | Prueba funcional |
| RF-VEN-03 | El sistema debe permitir buscar, ver detalle, generar PDF y anular una venta, y agregar/eliminar productos antes de confirmarla. | Media | HU_76-80, HU_82 | Prueba funcional |
| RF-VEN-04 | Cuando se confirme una venta, el sistema debe descontar automáticamente el stock de cada producto vendido. | Alta | Regla de negocio | Prueba funcional |

### 4.8 Créditos y Abonos
**4.8.1** Prioridad Alta — modela la cartera de clientes mayoristas descrita en la ficha.

**4.8.3 Requerimientos funcionales**

| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RF-CRE-01 | El sistema debe permitir al Administrador crear un crédito para un cliente mayorista con cupo máximo y saldo pendiente. | Alta | HU_85 | Prueba funcional |
| RF-CRE-02 | El sistema debe permitir listar, buscar, ver detalle, cambiar estado y anular un crédito. | Alta | HU_83-88 | Prueba funcional |
| RF-CRE-03 | El sistema debe permitir registrar un abono a un crédito, reduciendo el saldo pendiente. | Alta | Tabla `Fertilizers` (abonos) | Prueba funcional |
| RF-CRE-04 | El sistema debe permitir a Vendedor y Cliente listar, buscar y ver el detalle de créditos según su alcance (todos para Vendedor, propios para Cliente). | Media | HU_89-93 | Prueba funcional |
| RF-CRE-05 | Cuando llegue la fecha de pago acordada, el sistema debe exigir que el saldo del crédito quede en cero antes de permitir nuevos pedidos a crédito para ese cliente. | Alta | Ficha — condición de cartera | Prueba funcional |

### 4.9 Pedidos
**4.9.3 Requerimientos funcionales**

| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RF-PED-01 | El sistema debe permitir crear un pedido asociado a un cliente, agregar/eliminar productos y generar su PDF. | Alta | HU_97, HU_100, HU_101, HU_102 | Prueba funcional |
| RF-PED-02 | El sistema debe permitir listar, buscar, ver detalle y anular un pedido. | Media | HU_95, HU_96, HU_98, HU_99 | Prueba funcional |
| RF-PED-03 | Cuando un pedido en estado "separado" no sea reclamado ni pagado dentro de 24 horas, el sistema debe devolver los productos al stock disponible y cancelar el pedido. | Alta | Ficha — plan separe 24h | Prueba funcional |

## 5. Otros requerimientos no funcionales

### 5.1 Rendimiento
| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RNF-REN-01 | El catálogo público debe cargar en menos de 2 segundos en el percentil 95, con hasta 100 usuarios concurrentes. | Media | Inferido (TBD-05) | Prueba de carga |

### 5.2 Seguridad física / safety
No aplica de forma directa; un error en el descuento de stock (`RF-VEN-04`, `RF-COM-04`) o en el cálculo de crédito (`RF-CRE-*`) causa perjuicio económico, cubierto por la validación funcional y la bitácora de `RNF-SEG-02`.

### 5.3 Seguridad informática y privacidad
| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RNF-SEG-01 | Toda comunicación cliente-servidor debe cifrarse con TLS 1.2+. | Alta | Buena práctica | Inspección |
| RNF-SEG-02 | El sistema debe registrar en bitácora cada creación, edición, anulación y cambio de estado de compras, ventas y créditos, con usuario y fecha/hora. | Alta | Objetivo — seguridad de la información | Inspección |
| RNF-PRI-01 | El sistema debe cumplir la Ley 1581 de 2012 en el tratamiento de datos personales de clientes y proveedores. | Alta | Marco legal colombiano | Inspección |
| RNF-SEG-03 | Las contraseñas deben almacenarse cifradas (hash con sal) y nunca registrarse en bitácoras. | Alta | Buena práctica | Inspección |

### 5.4 Atributos de calidad
| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RNF-USA-01 | Todo formulario debe validar campos obligatorios en línea antes de permitir el envío. | Alta | Wireframes | Demostración |
| RNF-CAL-01 | El sistema debe estar disponible el 99% del tiempo en horario comercial. | Media | Inferido (TBD-06) | Análisis |

### 5.5 Reglas de negocio
| ID | Regla | RF que la refuerzan |
|---|---|---|
| RN-01 | El margen de ganancia es 20% para clientes mayoristas y 25% para clientes al detal, calculado sobre el costo de compra registrado. | RF-VEN-01 |
| RN-02 | Un pedido "separado" no reclamado ni pagado en 24 horas se cancela y su stock vuelve a estar disponible. | RF-PED-03 |
| RN-03 | Solo el Administrador puede eliminar registros (proveedores, roles, usuarios); el Vendedor tiene acceso de creación/consulta pero no de eliminación en la mayoría de módulos. | RF-PRO-01/02, RF-ROL-01 |

## 6. Otros requerimientos
- **Base de datos:** 14 tablas ya definidas (2.5); cambios de esquema deben preservar las relaciones Roles↔Permissions, Usuarios→Roles, Clients→Credit/Sales, Products→Category, Shopping→Supplier.
- **Internacionalización:** fuera de alcance (solo español, COP).
- **Migración de datos:** no aplica (no existe sistema previo automatizado).

## Apéndice A: Glosario
| Término | Definición |
|---|---|
| Plan separe | Reserva temporal de un pedido por 24 horas mientras el cliente paga y reclama |
| Cartera / crédito | Cupo de compra a crédito otorgado a un cliente mayorista |
| Abono | Pago parcial que reduce el saldo pendiente de un crédito |

## Apéndice B: Modelos de análisis
Modelo entidad-relación de 14 tablas en `Base de Datos/Bases de datos Proyecto Sena.png`, resumido en `Almacen_El_hueco.md`. Wireframes completos (109 páginas) en `Wireframe/tienda de ropa.pdf`.

## Apéndice C: Lista TBD
| ID TBD | Sección | Qué falta | Quién decide | Fecha límite |
|---|---|---|---|---|
| TBD-01 | 2.7 | Confirmar si el costo de compra se registra por producto o por lote | Dueña del negocio | Antes de diseñar RF-PRD |
| TBD-02 | 2.7, 4.9 | Confirmar reglas exactas del "plan separe" (aplica a ventas, pedidos o ambos) | Dueña del negocio | Antes de construir RF-PED-03 |
| TBD-03 | 2.7, 3.3 | Proveedor de correo transaccional | Administrador del proyecto | Antes de construir notificaciones |
| TBD-04 | 3.3 | Confirmar si se contratará pasarela de pago con tarjeta | Dueña del negocio | Antes de construir checkout con tarjeta |
| TBD-05 | 5.1 | Carga concurrente real esperada | Dueña del negocio | Antes de pruebas de rendimiento |
| TBD-06 | 5.4 | Horario comercial exacto para el SLA de disponibilidad | Dueña del negocio | Antes de definir SLA |
