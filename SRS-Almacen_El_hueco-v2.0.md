# SRS — Sistema de Gestión de Compras, Inventario y Ventas

## 1. Introducción

### 1.1 Propósito

Esta Especificación de Requerimientos de Software define el comportamiento funcional y las restricciones no funcionales del **Sistema de Gestión de Compras, Inventario y Ventas** para una bodega de venta de ropa ubicada en El Hueco (Medellín), con más de 30 años en el mercado, que atiende clientes mayoristas y al detal (nombre por definir, TBD-01). Cubre el sistema completo: roles y permisos, usuarios y acceso, categorías, productos y existencias, proveedores, compras, clientes, pedidos, créditos y abonos, ventas y tablero de desempeño.

Esta es la **versión 2.0**. Sustituye a la v1.0 (2026-08-06), que solo recogía una parte de la matriz de historias de usuario. La v2.0 cubre el total del sistema: 12 características, 107 historias de usuario y 159 requerimientos funcionales, y sirve de insumo directo para el Desarrollo Guiado por Especificaciones (Spec-Driven Development) con GitHub spec-kit.

### 1.2 Convenciones del documento

- `RF-<CAR>-##` — requerimiento funcional; `<CAR>` es el código de la característica (tabla de la sección 4). La numeración es correlativa dentro de cada característica y no se reutiliza.
- `RNF-<CAT>-##` — requerimiento no funcional, con categorías fijas: `REN` rendimiento, `SEG` seguridad informática, `PRI` privacidad y datos personales, `SAF` seguridad física/safety, `USA` usabilidad, `CAL` otros atributos de calidad, `TEC` restricción tecnológica.
- `RN-##` — regla de negocio; `HU-##` — historia de usuario (`historias-usuario-Almacen_El_hueco.md`); `TBD-##` — asunto pendiente (Apéndice C).
- `FR-###` — numeración de requerimientos dentro de cada spec de spec-kit; cada FR indica entre paréntesis el `RF-` del que proviene.
- Prioridad: **Alta** (sin esto el sistema no cumple su propósito), **Media** (el sistema es utilizable con trabajo manual adicional), **Baja** (mejora postergable). La prioridad del RF es la de su historia.
- «Debe» expresa una obligación vinculante. *Fuente* indica la historia v2.0 y el código de la matriz Excel del que proviene, o «inferida» si se dedujo de la ficha.
- La característica (sección 4) equivale a un **módulo**, a una **épica** del archivo de historias y a una **spec** (`specs/NNN-modulo/spec.md`).

### 1.3 Audiencia objetivo y sugerencias de lectura

- **Aprendices / equipo de desarrollo:** secciones 2.5, 3, 4 y 5 completas; luego la spec del módulo asignado y `constitution.md`.
- **QA / pruebas:** sección 4 (columna Verificación), sección 5 y los criterios Given-When-Then del archivo de historias.
- **Cliente (Almacén El Hueco (Medellín)):** secciones 1 y 2 para validar alcance y objetivos.
- **Instructores / Product Owner:** sección 4 (trazabilidad), Apéndice C (TBD) y Apéndice D (trazabilidad HU → RF → spec).

### 1.4 Alcance del producto

El sistema es una **aplicación web responsive** que reemplaza el control manual de existencias, la toma de pedidos por WhatsApp y el programa de inventario actual (complejo, inestable y dependiente de un desarrollador externo). La dueña y los vendedores controlan existencias, compran a proveedores, toman y despachan pedidos, venden con el margen correcto, otorgan crédito a mayoristas y reciben abonos; los clientes consultan el catálogo, hacen pedidos y siguen sus pedidos, créditos y abonos.

Objetivos de negocio (ficha): eliminar errores y reprocesos de inventario, garantizar la disponibilidad real de productos, aplicar automáticamente las reglas de pedidos (separación 24 horas) y de márgenes (20 % mayorista, 25 % detal), controlar la cartera de los mayoristas y contar con informes confiables para decidir.

**Fuera de alcance de esta versión:**

- Tienda en línea con pasarela de pagos: los pagos (efectivo o transferencia) se registran; no se procesan en línea.
- Integración con transportadoras: el envío se registra con el número de guía digitado.
- Facturación electrónica ante la DIAN (TBD-03), contabilidad y nómina.
- Recepción automática de las colecciones que los proveedores envían por WhatsApp.

### 1.5 Referencias

- Ficha del proyecto — `Ficha Proyecto/Proyecto almacen hueco tecnico.docx`.
- Matriz de historias de usuario — `Matriz Historias de Usuario/Matriz Historias de Usuario proyecto May0 22.xlsx` (135 filas, con historias repetidas por rol y algunos códigos duplicados).
- SRS v1.0 e historias v1.0 — `Requisitos (SRS)/v1.0/`.
- IEEE Std 830-1998, *Recommended Practice for Software Requirements Specifications*.
- Ley 1581 de 2012 (protección de datos personales); Ley 1480 de 2011 (Estatuto del Consumidor).
- GitHub spec-kit — https://github.com/github/spec-kit.

## 2. Descripción general

### 2.1 Perspectiva del producto

Producto nuevo que reemplaza el programa de inventario actual y los procesos por WhatsApp. Monolito web: un servidor Node.js/Express expone la API REST y sirve el frontend, sobre MySQL. Servicio externo: correo para recuperación de contraseña y envío de comprobantes (TBD-02). Los datos del programa actual pueden migrarse (sección 6.4).

### 2.2 Funciones del producto

- **Roles y permisos** — creación, edición, consulta, estado y eliminación de roles; asociación, consulta y retiro de permisos.
- **Gestión de usuarios** — creación, consulta, edición, estado, eliminación y reporte de usuarios; perfil propio del vendedor.
- **Gestión de acceso** — inicio y cierre de sesión, registro de clientes, recuperación y restablecimiento de contraseña.
- **Categorías de productos** — categorías jerárquicas de productos con historial de cambios.
- **Productos y existencias** — registro y mantenimiento de productos (referencia, talla, color), precios por margen, existencias, alertas y catálogo.
- **Proveedores** — registro, consulta, modificación, estado y eliminación de proveedores.
- **Compras** — registro de compras con sus productos, consulta, anulación con reversión de existencias y PDF.
- **Clientes** — registro, consulta, edición, estado y eliminación de clientes mayoristas y al detal.
- **Pedidos** — pedidos de clientes con separación de 24 horas, estados, productos, anulación, envío y PDF.
- **Créditos y abonos** — créditos (cartera) de mayoristas, estados y anulación; abonos a pedidos y créditos con comprobantes.
- **Ventas** — ventas directas y facturación de pedidos con margen, IVA, comprobante, consulta, anulación y exportación.
- **Desempeño organizacional** — reportes comparativos de ventas, productos destacados (pareto y rotación), ventas por categoría, compras, ganancias y existencias.

### 2.3 Clases de usuario y características

| Clase | Descripción | Frecuencia de uso | Privilegios | Importancia |
|---|---|---|---|---|
| Administrador | Dueña de la bodega; configura el sistema, compra a proveedores, otorga créditos y analiza el negocio | Diaria | Acceso total | Alta |
| Vendedor | Trabajador de la bodega que atiende el chat, toma, separa y despacha pedidos, vende y recibe abonos | Diaria | Productos (sin eliminar ni ver costos si no tiene permiso), proveedores (consulta), compras (consulta), clientes, pedidos, ventas, créditos y abonos de sus clientes asignados | Alta |
| Cliente | Cliente mayorista (con o sin crédito) o al detal registrado | Semanal (mayorista) u ocasional (detal) | Catálogo, sus pedidos, créditos, abonos y comprobantes | Media |

### 2.4 Ambiente de operación

Navegadores Chrome, Edge, Firefox y Safari en sus dos últimas versiones mayores; computador en la bodega (dueña, vendedores) y celular (vendedores y clientes: la ficha pide consultas desde dispositivos móviles). Servidor Node.js 20 LTS y MySQL 8.

### 2.5 Restricciones de diseño e implementación

El stack es una restricción del programa de formación (no una preferencia de diseño) y se detalla en `constitution.md`:

| ID | Requerimiento | Prioridad | Verificación |
|---|---|---|---|
| RNF-TEC-01 | El backend debe ser un monolito en Node.js 20 LTS con Express, organizado por capas (rutas, controladores, servicios, repositorios). | Alta | Inspección |
| RNF-TEC-02 | La base de datos debe ser MySQL 8, accedida con `mysql2/promise` mediante pool y consultas parametrizadas, sin ORM. | Alta | Inspección |
| RNF-TEC-03 | El frontend debe construirse con HTML5, CSS3 y JavaScript vanilla (ES2020, módulos ES), sin frameworks ni librerías. | Alta | Inspección |
| RNF-TEC-04 | La comunicación debe hacerse mediante una API REST JSON versionada en `/api/v1` con autenticación JWT. | Alta | Inspección |

### 2.6 Documentación de usuario

Manual de usuario por rol (Administrador, Vendedor, Cliente) y manual técnico (instalación, variables de entorno, scripts SQL, migración inicial y colección de pruebas), en PDF.

### 2.7 Supuestos y dependencias

- **Supuesto:** Cada combinación de referencia, talla y color se maneja como un producto con código propio (SKU) y su propia existencia.
- **Supuesto:** El precio de venta se calcula a partir del costo promedio del producto con el margen del tipo de cliente (mayorista 20 %, detal 25 %), configurable por el Administrador.
- **Supuesto:** Los pagos de clientes son en efectivo o transferencia (ficha); se registra el comprobante de transferencia.
- **Supuesto:** La aplicación del IVA depende del régimen tributario de la bodega (TBD-04); el sistema permite configurarlo (por defecto 0 %).
- **Dependencia:** Servicio de correo SMTP (TBD-02).

## 3. Requerimientos de interfaz externa

### 3.1 Interfaces de usuario

Interfaz web en español con menú según permisos: Inicio (tablero), Productos, Categorías, Proveedores, Compras, Clientes, Pedidos, Ventas, Créditos y abonos, Reportes y Configuración. Portal del cliente con Catálogo, Mis pedidos, Mis créditos y Mis abonos.

Estándares: tablas con buscador sin distinción de mayúsculas, filtros, orden por columnas, paginación de 10 registros, textos largos truncados con puntos suspensivos y orden descendente por fecha; formularios con validación en línea y confirmación con `<dialog>` antes de guardar cambios, eliminar o anular; mensajes de éxito o error con el texto definido en cada historia; estados con etiqueta y color (Activo verde, Inactivo gris/rojo); formato `$ 85.000`, fecha dd/mm/aaaa.

### 3.2 Interfaces de hardware

No aplica: el sistema no interactúa con hardware especializado. Los lectores de código de barras funcionan como teclado y la impresión usa la impresora del sistema operativo.

### 3.3 Interfaces de software

- **MySQL 8** — almacenamiento de todas las entidades (sección 6.1).
- **Servicio de correo (SMTP)** — recuperación de contraseña y envío de comprobantes y pedidos en PDF (TBD-02).
- **Generación de PDF y Excel (.xlsx)** en el servidor, sin complementos externos instalados en el equipo del usuario.

### 3.4 Interfaces de comunicaciones

HTTPS (TLS 1.2 o superior) con JSON sobre la API REST `/api/v1` y token JWT en `Authorization: Bearer`. Las listas se actualizan después de cada operación sin recargar la página.

## 4. Características del sistema

Códigos de característica: `ROL` Roles y permisos, `USR` Gestión de usuarios, `ACC` Gestión de acceso, `CAT` Categorías de productos, `PRD` Productos y existencias, `PRO` Proveedores, `COM` Compras, `CLI` Clientes, `PED` Pedidos, `CRE` Créditos y abonos, `VEN` Ventas, `DES` Desempeño organizacional.

| § | Característica | Código | Prioridad | HU | RF | Spec |
|---|---|---|---|---|---|---|
| 4.1 | Roles y permisos | ROL | Alta | 11 | 17 | `001-roles-permisos` |
| 4.2 | Gestión de usuarios | USR | Alta | 10 | 12 | `002-gestion-usuarios` |
| 4.3 | Gestión de acceso | ACC | Alta | 5 | 7 | `003-gestion-acceso` |
| 4.4 | Categorías de productos | CAT | Alta | 7 | 9 | `004-categorias` |
| 4.5 | Productos y existencias | PRD | Alta | 11 | 24 | `005-productos` |
| 4.6 | Proveedores | PRO | Alta | 7 | 7 | `006-proveedores` |
| 4.7 | Compras | COM | Alta | 8 | 11 | `007-compras` |
| 4.8 | Clientes | CLI | Alta | 7 | 8 | `008-clientes` |
| 4.9 | Pedidos | PED | Alta | 13 | 25 | `009-pedidos` |
| 4.10 | Créditos y abonos | CRE | Alta | 15 | 21 | `010-creditos-abonos` |
| 4.11 | Ventas | VEN | Alta | 9 | 13 | `011-ventas` |
| 4.12 | Desempeño organizacional | DES | Media | 4 | 5 | `012-desempeno` |

### 4.1 Roles y permisos

**4.1.1 Descripción y prioridad**

Administra los roles y sus permisos para controlar el acceso a los procesos del aplicativo, con historial de cambios. **Prioridad: Alta.**

Actores: Administrador. Historias: HU-01, HU-02, HU-03, HU-04, HU-05, HU-06, HU-07, HU-08, HU-09, HU-10, HU-11. Spec: `specs/001-roles-permisos/spec.md`.

**4.1.2 Secuencias de estímulo/respuesta**

| HU | Estímulo del actor | Respuesta del sistema |
|---|---|---|
| HU-01 | Administrador solicita crear un rol con nombre, descripción y permisos asociados | El sistema crea el rol activo y muestra «Rol creado correctamente». |
| HU-02 | Administrador solicita modificar el nombre y la descripción de un rol | Se guarda, se registra en el historial y veo «Se ha editado el rol correctamente». |
| HU-03 | Administrador solicita ver los roles registrados | Veo nombre, descripción y estado, paginados de 10 en 10. |
| HU-04 | Administrador solicita buscar roles por nombre o palabras clave | Veo una lista ordenada y paginada de los roles coincidentes, o «No se encontraron resultados». |
| HU-05 | Administrador solicita ver la información de un rol | Veo nombre, descripción, estado, fecha de creación, fecha de última modificación, usuario que lo creó y sus permisos. |
| HU-06 | Administrador solicita activar o inactivar un rol | Su etiqueta cambia a Inactivo (gris) y no se ofrece al crear usuarios. |
| HU-07 | Administrador solicita eliminar un rol que no se usa | Se elimina y veo «Se ha eliminado correctamente el rol». |
| HU-08 | Administrador solicita ver los permisos disponibles y asignar uno o varios a un rol | Veo los permisos disponibles y selecciono uno o varios para asociarlos. |
| HU-09 | Administrador solicita ver los permisos de un rol con su descripción y estado | Veo nombre, descripción y estado de cada uno, paginados si son más de 10. |
| HU-10 | Administrador solicita buscar permisos asociados a un rol por id o nombre | Veo los coincidentes o «No se encontraron resultados». |
| HU-11 | Administrador solicita retirar un permiso asociado a un rol | Se desasocia y la lista se actualiza sin recargar. |

**4.1.3 Requerimientos funcionales**

| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RF-ROL-01 | El sistema debe crear roles con nombre único, descripción y permisos asociados, todos obligatorios, en estado activo por defecto y previa confirmación. | Alta | HU-01 · HU_08 | Prueba funcional (API) |
| RF-ROL-02 | El sistema debe rechazar nombres de rol duplicados. | Alta | HU-01 · HU_08 | Prueba funcional (API) |
| RF-ROL-03 | El sistema debe permitir solo al Administrador editar nombre y descripción de un rol, con confirmación y mensaje de resultado. | Alta | HU-02 · HU_09 | Prueba funcional (API) |
| RF-ROL-04 | El sistema debe impedir cambiar el nombre de un rol con dependencias asociadas. | Alta | HU-02 · HU_09 | Prueba funcional (API) |
| RF-ROL-05 | El sistema debe guardar en el historial quién y cuándo modificó el rol. | Alta | HU-02 · HU_09 | Prueba funcional (API) |
| RF-ROL-06 | El sistema debe listar nombre, descripción y estado de los roles con paginación, solo para el Administrador, e informar cuando no haya roles. | Media | HU-03 · HU_06 | Prueba funcional (API) |
| RF-ROL-07 | El sistema debe buscar roles por nombre o palabras clave de la descripción, mostrando resultados ordenados y paginados o un mensaje si no hay. | Media | HU-04 · HU_07 | Prueba funcional (API) |
| RF-ROL-08 | El sistema debe mostrar el detalle del rol con nombre, descripción, estado, fechas de creación y modificación, usuario creador y permisos, solo a usuarios autorizados. | Media | HU-05 · HU_11 | Prueba de interfaz + API |
| RF-ROL-09 | El sistema debe cambiar el estado de un rol entre activo e inactivo mostrando el estado con etiqueta y color, solo para usuarios con permiso. | Alta | HU-06 · HU_12 | Prueba funcional (API) |
| RF-ROL-10 | El sistema debe impedir inactivar roles con usuarios activos o roles base. | Alta | HU-06 · HU_12 | Prueba funcional (API) |
| RF-ROL-11 | El sistema debe eliminar roles sin usuarios asociados, con confirmación y mensaje de resultado, habilitando la acción solo al Administrador. | Media | HU-07 · HU_10 | Prueba funcional (API) |
| RF-ROL-12 | El sistema debe asociar uno o varios permisos disponibles a un rol. | Alta | HU-08 · HU_02 | Prueba funcional (API) |
| RF-ROL-13 | El sistema debe validar que los nombres de permisos solo usen letras, números, guion bajo y guion medio. | Alta | HU-08 · HU_02 | Prueba funcional (API) |
| RF-ROL-14 | El sistema debe listar los permisos de un rol con nombre, descripción y estado, paginados cuando superen 10, solo para administradores autenticados. | Media | HU-09 · HU_01 | Prueba funcional (API) |
| RF-ROL-15 | El sistema debe reflejar de inmediato los cambios de permisos y registrarlos en el historial. | Media | HU-09 · HU_01 | Prueba funcional (API) |
| RF-ROL-16 | El sistema debe buscar los permisos de un rol por id o nombre, solo para administradores, informando cuando no haya resultados. | Baja | HU-10 · HU_05 | Prueba funcional (API) |
| RF-ROL-17 | El sistema debe retirar permisos seleccionados de un rol con confirmación, actualizando la lista en tiempo real y manteniendo al menos uno. | Media | HU-11 · HU_03 | Prueba funcional (API) |

### 4.2 Gestión de usuarios

**4.2.1 Descripción y prioridad**

Administra las cuentas de la dueña, los vendedores y los clientes registrados, y permite a cada usuario mantener sus datos personales. **Prioridad: Alta.**

Actores: Administrador, Vendedor. Historias: HU-12, HU-13, HU-14, HU-15, HU-16, HU-17, HU-18, HU-19, HU-20, HU-21. Depende de: 001-roles-permisos. Spec: `specs/002-gestion-usuarios/spec.md`.

**4.2.2 Secuencias de estímulo/respuesta**

| HU | Estímulo del actor | Respuesta del sistema |
|---|---|---|
| HU-12 | Administrador solicita crear usuarios con nombre, apellido, documento, correo, rol y contraseña | Veo «Usuario creado correctamente». |
| HU-13 | Administrador solicita ver todos los usuarios con sus datos básicos | Veo nombre, correo, rol y estado, paginados si superan 10, con filtros por rol y estado. |
| HU-14 | Administrador solicita buscar usuarios por documento, nombre o palabras clave | Veo los mismos resultados; si no hay, veo «No se encontraron resultados». |
| HU-15 | Administrador solicita ver los datos de un usuario | Veo nombre, apellido, tipo y número de documento, ubicación, correo, celular, dirección, rol y estado, con la contraseña oculta. |
| HU-16 | Administrador solicita editar cualquier dato de un usuario | Veo «Usuario modificado correctamente». |
| HU-17 | Administrador solicita activar o inactivar un usuario | Veo «Estado del usuario actualizado correctamente». |
| HU-18 | Administrador solicita eliminar un usuario sin dependencias | Se elimina y veo el mensaje de éxito. |
| HU-19 | Vendedor solicita ver el detalle completo de mi información | Veo nombre, apellido, tipo y número de documento, ubicación, correo, celular, dirección y rol, ordenados y legibles, con la contraseña enmascarada. |
| HU-20 | Vendedor solicita editar mis datos personales | Veo «El usuario ha sido modificado correctamente». |
| HU-21 | Administrador solicita generar un reporte de usuarios por rol y estado | Descargo un PDF o Excel con la lista y los totales. |

**4.2.3 Requerimientos funcionales**

| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RF-USR-01 | El sistema debe crear usuarios con nombre, apellido, tipo y número de documento, correo único y válido, rol y contraseña, todos obligatorios. | Alta | HU-12 · HU_17 | Prueba funcional (API) |
| RF-USR-02 | El sistema debe mostrar los mensajes de resultado definidos. | Alta | HU-12 · HU_17 | Prueba de interfaz + API |
| RF-USR-03 | El sistema debe listar los usuarios con nombre, correo, rol y estado, paginados y filtrables por rol y estado. | Alta | HU-13 · HU_15 | Prueba funcional (API) |
| RF-USR-04 | El sistema debe buscar usuarios por documento, nombre o palabras clave sin distinguir mayúsculas. | Media | HU-14 · HU_16 | Prueba funcional (API) |
| RF-USR-05 | El sistema debe mostrar el detalle del usuario sin exponer la contraseña. | Media | HU-15 · HU_19 | Prueba de interfaz + API |
| RF-USR-06 | El sistema debe permitir al Administrador editar todos los datos de un usuario validando nombre, correo, teléfono, rol y estado. | Media | HU-16 · HU_18 | Prueba funcional (API) |
| RF-USR-07 | El sistema debe permitir solo al Administrador cambiar el estado de usuarios entre activo e inactivo, con el mensaje de éxito definido. | Alta | HU-17 · HU_21 | Prueba funcional (API) |
| RF-USR-08 | El sistema debe eliminar usuarios sin dependencias, con la confirmación definida, solo por el Administrador. | Baja | HU-18 · HU_20 | Prueba funcional (API) |
| RF-USR-09 | El sistema debe impedir eliminar al único Administrador. | Baja | HU-18 · HU_20 | Prueba funcional (API) |
| RF-USR-10 | El sistema debe mostrar al usuario su información completa con la contraseña enmascarada. | Media | HU-19 · HU_14 | Prueba de interfaz + API |
| RF-USR-11 | El sistema debe permitir al usuario editar nombre, apellido, correo, celular, dirección y contraseña, e impedir modificar documento, ubicación y rol. | Media | HU-20 · HU_13 | Prueba funcional (API) |
| RF-USR-12 | El sistema debe generar el reporte de usuarios por rol y estado con totales, exportable a PDF y Excel. | Baja | HU-21 · Inferida (ficha) | Prueba funcional (API) |

### 4.3 Gestión de acceso

**4.3.1 Descripción y prioridad**

Controla el ingreso al sistema, el registro de clientes y la recuperación de contraseña. **Prioridad: Alta.**

Actores: Administrador, Vendedor, Cliente. Historias: HU-22, HU-23, HU-24, HU-25, HU-26. Depende de: 002-gestion-usuarios. Spec: `specs/003-gestion-acceso/spec.md`.

**4.3.2 Secuencias de estímulo/respuesta**

| HU | Estímulo del actor | Respuesta del sistema |
|---|---|---|
| HU-22 | Usuario registrado solicita ingresar con mi usuario (correo) y contraseña | Veo «Sesión iniciada» y entro al inicio de mi rol. |
| HU-23 | Usuario autenticado solicita cerrar mi sesión | El token se invalida en el servidor y veo «Se ha cerrado la sesión correctamente». |
| HU-24 | Usuario registrado solicita solicitar el restablecimiento con mi correo | Veo «Se ha enviado el procedimiento para restablecer la contraseña» (si el correo existe, recibe un enlace de 30 minutos). |
| HU-25 | Usuario registrado solicita definir una nueva contraseña | Veo «Se ha restablecido correctamente la contraseña». |
| HU-26 | Visitante solicita crear mi cuenta de cliente | Se crea mi usuario Cliente y mi ficha de cliente al detal, pendiente de clasificación como mayorista por la bodega. |

**4.3.3 Requerimientos funcionales**

| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RF-ACC-01 | El sistema debe autenticar con usuario (correo) y contraseña obligatorios, validando que sean correctos y que la cuenta esté activa. | Alta | HU-22 · HU_22 | Prueba funcional (API) |
| RF-ACC-02 | El sistema debe mostrar los mensajes de éxito y error definidos y bloquear temporalmente tras 5 intentos fallidos. | Alta | HU-22 · HU_22 | Prueba de interfaz + API |
| RF-ACC-03 | El sistema debe cerrar la sesión con confirmación, invalidando el token en el servidor. | Alta | HU-23 · HU_23 | Prueba funcional (API) |
| RF-ACC-04 | El sistema debe enviar un enlace de restablecimiento de un solo uso y 30 minutos de vigencia, mostrando el mismo mensaje exista o no el correo. | Alta | HU-24 · HU_24 | Prueba funcional (entorno de pruebas de correo) |
| RF-ACC-05 | El sistema debe restablecer la contraseña con un enlace vigente, exigiendo coincidencia y la política de complejidad. | Alta | HU-25 · HU_25 | Prueba funcional (API) |
| RF-ACC-06 | El sistema debe permitir el registro de clientes con sus datos, contraseña y autorización de datos, creando su ficha como cliente al detal. | Alta | HU-26 · Inferida (ficha) | Prueba funcional (API) |
| RF-ACC-07 | El sistema debe vincular la cuenta a la ficha existente cuando el documento ya esté registrado por la bodega y no tenga usuario. | Alta | HU-26 · Inferida (ficha) | Prueba funcional (API) |

### 4.4 Categorías de productos

**4.4.1 Descripción y prioridad**

Organiza el catálogo en categorías jerárquicas (p. ej. Dama › Jeans) para facilitar la búsqueda y el control de existencias. **Prioridad: Alta.**

Actores: Administrador. Historias: HU-27, HU-28, HU-29, HU-30, HU-31, HU-32, HU-33. Depende de: 001-roles-permisos. Spec: `specs/004-categorias/spec.md`.

**4.4.2 Secuencias de estímulo/respuesta**

| HU | Estímulo del actor | Respuesta del sistema |
|---|---|---|
| HU-27 | Administrador solicita crear una categoría con nombre, descripción y categoría padre opcional | Aparece en la lista sin recargar. |
| HU-28 | Administrador solicita ver las categorías ordenadas alfabéticamente | Veo una tabla paginada ordenada alfabéticamente con nombre, categoría padre, número de productos y estado. |
| HU-29 | Administrador solicita buscar categorías por id, nombre o palabra clave | Solo se muestran las categorías coincidentes. |
| HU-30 | Administrador solicita ver la información completa de una categoría | Veo sus datos, fechas de creación y última modificación y puedo editar la descripción allí mismo. |
| HU-31 | Administrador solicita modificar el nombre y la descripción de una categoría y poder restaurar una versión anterior | Se actualiza y la versión anterior queda en el historial. |
| HU-32 | Administrador solicita eliminar una categoría sin uso | Se elimina. |
| HU-33 | Administrador solicita activar o inactivar una categoría | Veo «El estado de la categoría se actualizó correctamente» y ya no se ofrece al crear productos. |

**4.4.3 Requerimientos funcionales**

| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RF-CAT-01 | El sistema debe crear categorías con nombre único obligatorio, descripción y categoría padre opcional. | Alta | HU-27 · HU_28 | Prueba funcional (API) |
| RF-CAT-02 | El sistema debe mostrar la nueva categoría en la lista sin recargar la página. | Alta | HU-27 · HU_28 | Prueba de interfaz + API |
| RF-CAT-03 | El sistema debe listar las categorías paginadas y ordenadas alfabéticamente con su categoría padre, número de productos y estado. | Alta | HU-28 · HU_26 | Prueba funcional (API) |
| RF-CAT-04 | El sistema debe buscar categorías por id, parte del nombre o palabra clave mostrando solo las coincidentes. | Media | HU-29 · HU_27 | Prueba funcional (API) |
| RF-CAT-05 | El sistema debe mostrar el detalle de la categoría con fechas de creación y modificación y permitir editar su descripción desde esa vista. | Media | HU-30 · HU_29 | Prueba de interfaz + API |
| RF-CAT-06 | El sistema debe permitir editar nombre y descripción de una categoría registrando la versión anterior en el historial. | Media | HU-31 · HU_30 | Prueba funcional (API) |
| RF-CAT-07 | El sistema debe permitir restaurar una versión anterior de la categoría. | Media | HU-31 · HU_30 | Prueba funcional (API) |
| RF-CAT-08 | El sistema debe eliminar categorías sin productos ni subcategorías, previa confirmación, e impedirlo con advertencia en caso contrario. | Media | HU-32 · HU_31 | Prueba funcional (API) |
| RF-CAT-09 | El sistema debe cambiar el estado de una categoría entre activa e inactiva con el mensaje definido y excluir las inactivas al asociar productos. | Alta | HU-33 · HU_32 | Prueba funcional (API) |

### 4.5 Productos y existencias

**4.5.1 Descripción y prioridad**

Gestiona los productos con sus características, precios y existencias hasta su descontinuación, controla el stock mínimo y publica el catálogo para los clientes. Las historias de Administrador y Vendedor sobre la misma acción se unifican; los permisos marcan las diferencias. **Prioridad: Alta.**

Actores: Administrador, Vendedor, Cliente. Historias: HU-34, HU-35, HU-36, HU-37, HU-38, HU-39, HU-40, HU-41, HU-42, HU-43, HU-44. Depende de: 004-categorias. Spec: `specs/005-productos/spec.md`.

**4.5.2 Secuencias de estímulo/respuesta**

| HU | Estímulo del actor | Respuesta del sistema |
|---|---|---|
| HU-34 | Administrador o Vendedor solicita registrar un producto con código, nombre, descripción, categoría, talla, color, costo, existencia inicial, estado e imágenes | El sistema crea el producto activo con precio mayorista $ 48.000 y detal $ 50.000 y muestra «Producto creado exitosamente». |
| HU-35 | Administrador o Vendedor solicita editar la información de un producto | Veo sus datos actuales (nombre, descripción, categoría, costo, precios, stock y estado). |
| HU-36 | Administrador o Vendedor solicita activar o inactivar un producto | Deja de verse en el catálogo y de venderse, y veo el mensaje de éxito. |
| HU-37 | Administrador o Vendedor solicita ver la lista de productos con filtros | Veo código, nombre, categoría, talla, color, precio detal, existencia disponible y estado, paginados de 10 en 10. |
| HU-38 | Administrador o Vendedor solicita buscar productos por código, nombre o palabras clave | Veo solo los productos coincidentes en nombre, código o descripción, paginados si superan 10. |
| HU-39 | Administrador o Vendedor solicita ver toda la información de un producto en un modal | Se abre un modal con id, código, nombre, descripción, categoría, talla, color, precios, estado, existencia, unidades separadas e imágenes. |
| HU-40 | Vendedor solicita ver para un rango de fechas las ventas, las variaciones de inventario y los cambios de estado de un producto | Veo unidades vendidas por semana, movimientos de inventario paginados y cambios de estado. |
| HU-41 | Administrador o Vendedor solicita eliminar un producto sin transacciones | Se elimina y queda registrado quién y cuándo lo eliminó. |
| HU-42 | Administrador solicita ver los productos cuya existencia está por debajo del mínimo | Los veo con existencia, mínimo, último proveedor y última fecha de compra. |
| HU-43 | Administrador solicita registrar ajustes de existencias con motivo | La existencia queda en 10 y se registra un movimiento de ajuste de −2. |
| HU-44 | Cliente o Visitante solicita ver el catálogo de productos disponibles con fotos, tallas, colores y precio | Los veo por categoría con foto, nombre, tallas y colores disponibles y el precio según mi tipo de cliente (detal para visitantes). |

**4.5.3 Requerimientos funcionales**

| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RF-PRD-01 | El sistema debe registrar productos con código único, nombre, descripción, categoría activa, talla, color, costo, existencia inicial, stock mínimo, estado e imágenes opcionales. | Alta | HU-34 · HU_33, HU_40 | Prueba funcional (API) |
| RF-PRD-02 | El sistema debe calcular los precios mayorista y detal con los márgenes configurados. | Alta | HU-34 · HU_33, HU_40 | Prueba funcional (API) |
| RF-PRD-03 | El sistema debe registrar la existencia inicial como movimiento de inventario. | Alta | HU-34 · HU_33, HU_40 | Prueba funcional (API) |
| RF-PRD-04 | El sistema debe permitir cargar imágenes solo a usuarios con el permiso correspondiente (JPG, PNG o WEBP, máximo 2 MB cada una). | Alta | HU-34 · HU_33, HU_40 | Prueba funcional (API) |
| RF-PRD-05 | El sistema debe permitir editar los datos del producto con el formulario precargado, confirmación y validaciones. | Alta | HU-35 · HU_34, HU_41 | Prueba funcional (API) |
| RF-PRD-06 | El sistema debe registrar en el historial los cambios de precio y costo. | Alta | HU-35 · HU_34, HU_41 | Prueba funcional (API) |
| RF-PRD-07 | El sistema debe impedir modificar la existencia por edición (solo por compras, ventas, pedidos y ajustes). | Alta | HU-35 · HU_34, HU_41 | Prueba funcional (API) |
| RF-PRD-08 | El sistema debe cambiar el estado del producto entre activo e inactivo con motivo, confirmación y mensaje de resultado, para usuarios con permiso. | Alta | HU-36 · HU_35, HU_42 | Prueba funcional (API) |
| RF-PRD-09 | El sistema debe ocultar los productos inactivos del catálogo y de las ventas y pedidos nuevos. | Alta | HU-36 · HU_35, HU_42 | Prueba funcional (API) |
| RF-PRD-10 | El sistema debe sugerir inactivar los productos sin ventas en los últimos 6 meses. | Alta | HU-36 · HU_35, HU_42 | Prueba funcional (API) |
| RF-PRD-11 | El sistema debe listar los productos con código, nombre, categoría, talla, color, precio, existencia disponible y estado, paginados y filtrables por id, nombre, categoría y estado. | Alta | HU-37 · HU_36, HU_43 | Prueba funcional (API) |
| RF-PRD-12 | El sistema debe ocultar el costo a los roles sin permiso de costos. | Alta | HU-37 · HU_36, HU_43 | Prueba funcional (API) |
| RF-PRD-13 | El sistema debe buscar productos por id, código, nombre o palabras clave sin distinguir mayúsculas, mostrando solo los coincidentes con paginación. | Alta | HU-38 · HU_37, HU_44 | Prueba funcional (API) |
| RF-PRD-14 | El sistema debe mostrar el detalle del producto en un modal con todos sus datos, existencia, unidades separadas e imágenes, ocultando costos a quien no tenga permiso. | Media | HU-39 · HU_38 | Prueba de interfaz + API |
| RF-PRD-15 | El sistema debe mostrar para un producto y un rango de fechas las ventas, los movimientos de inventario (paginados) y los cambios de estado. | Baja | HU-40 · HU_45 | Prueba de interfaz + API |
| RF-PRD-16 | El sistema debe eliminar productos sin transacciones, con confirmación, registrando usuario y fecha, solo para roles con permiso. | Baja | HU-41 · HU_39, HU_46 | Prueba funcional (API) |
| RF-PRD-17 | El sistema debe impedir eliminar productos con transacciones asociadas. | Baja | HU-41 · HU_39, HU_46 | Prueba funcional (API) |
| RF-PRD-18 | El sistema debe listar los productos con existencia disponible igual o menor a su mínimo, con su último proveedor y fecha de compra. | Alta | HU-42 · Inferida (ficha) | Prueba funcional (API) |
| RF-PRD-19 | El sistema debe permitir crear una compra a partir de los productos en alerta. | Alta | HU-42 · Inferida (ficha) | Prueba funcional (API) |
| RF-PRD-20 | El sistema debe registrar ajustes de existencias con motivo obligatorio como movimientos de inventario. | Media | HU-43 · Inferida (ficha) | Prueba funcional (API) |
| RF-PRD-21 | El sistema debe impedir ajustes que dejen la existencia por debajo de las unidades separadas. | Media | HU-43 · Inferida (ficha) | Prueba funcional (API) |
| RF-PRD-22 | El sistema debe mostrar el kardex de cada producto. | Media | HU-43 · Inferida (ficha) | Prueba de interfaz + API |
| RF-PRD-23 | El sistema debe publicar el catálogo de productos activos con fotos, tallas, colores, existencia disponible y precio según el tipo de cliente autenticado (detal para visitantes). | Alta | HU-44 · Inferida (ficha) | Prueba funcional (API) |
| RF-PRD-24 | El sistema debe filtrar el catálogo por categoría, talla y color y marcar los productos agotados. | Alta | HU-44 · Inferida (ficha) | Prueba funcional (API) |

### 4.6 Proveedores

**4.6.1 Descripción y prioridad**

Organiza la información de los proveedores de ropa (empresa, régimen, contacto) para gestionar las compras. **Prioridad: Alta.**

Actores: Administrador, Vendedor. Historias: HU-45, HU-46, HU-47, HU-48, HU-49, HU-50, HU-51. Depende de: 001-roles-permisos. Spec: `specs/006-proveedores/spec.md`.

**4.6.2 Secuencias de estímulo/respuesta**

| HU | Estímulo del actor | Respuesta del sistema |
|---|---|---|
| HU-45 | Administrador solicita registrar un proveedor con NIT, razón social, ciudad, contacto y datos de comunicación | Veo «Se ha agregado correctamente el proveedor». |
| HU-46 | Administrador o Vendedor solicita ver los proveedores activos | Veo NIT, razón social, correo, teléfono, ciudad, régimen y estado de los activos, paginados. |
| HU-47 | Administrador o Vendedor solicita buscar proveedores por NIT, razón social, teléfono, ubicación o correo | Veo los coincidentes en menos de 3 segundos, o «No se encontraron resultados». |
| HU-48 | Administrador o Vendedor solicita ver toda la información de un proveedor | Veo NIT, razón social, contacto con documento, ubicación, dirección, correo, teléfono, estado y sus últimas compras. |
| HU-49 | Administrador solicita actualizar los datos de un proveedor | Veo «Se ha modificado correctamente el proveedor». |
| HU-50 | Administrador solicita activar o inactivar un proveedor | Deja de ofrecerse en las compras nuevas. |
| HU-51 | Administrador solicita eliminar un proveedor sin compras | Veo «Se ha eliminado correctamente el proveedor». |

**4.6.3 Requerimientos funcionales**

| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RF-PRO-01 | El sistema debe registrar proveedores con NIT único, razón social, régimen, ciudad, ubicación, dirección, contacto (nombre, apellido, documento único), correo válido, teléfono y estado. | Alta | HU-45 · HU_49 | Prueba funcional (API) |
| RF-PRO-02 | El sistema debe listar los proveedores activos con NIT, razón social, correo, teléfono, ciudad, régimen y estado, paginados, permitiendo al Administrador ver inactivos. | Alta | HU-46 · HU_47, HU_54 | Prueba funcional (API) |
| RF-PRO-03 | El sistema debe buscar proveedores por NIT, razón social, teléfono, ubicación y correo sin distinguir mayúsculas. | Media | HU-47 · HU_48, HU_55 | Prueba funcional (API) |
| RF-PRO-04 | El sistema debe mostrar el detalle del proveedor con todos sus datos y sus últimas compras. | Media | HU-48 · HU_52, HU_56 | Prueba de interfaz + API |
| RF-PRO-05 | El sistema debe modificar proveedores activos, impidiendo cambiar NIT y razón social si tienen compras. | Media | HU-49 · HU_50 | Prueba funcional (API) |
| RF-PRO-06 | El sistema debe cambiar el estado del proveedor entre activo e inactivo, con confirmación. | Media | HU-50 · HU_53 | Prueba funcional (API) |
| RF-PRO-07 | El sistema debe eliminar, solo por el Administrador y con confirmación, proveedores sin compras asociadas. | Baja | HU-51 · HU_51 | Prueba funcional (API) |

### 4.7 Compras

**4.7.1 Descripción y prioridad**

Registra las compras a proveedores con sus productos, cantidades y costos, actualiza existencias y costo promedio, y permite consultar, anular y documentar en PDF cada compra. **Prioridad: Alta.**

Actores: Administrador, Vendedor. Historias: HU-52, HU-53, HU-54, HU-55, HU-56, HU-57, HU-58, HU-59. Depende de: 005-productos, 006-proveedores. Spec: `specs/007-compras/spec.md`.

**4.7.2 Secuencias de estímulo/respuesta**

| HU | Estímulo del actor | Respuesta del sistema |
|---|---|---|
| HU-52 | Administrador solicita registrar una compra con proveedor, método de pago, fecha y productos | El sistema registra la compra con código consecutivo, suma las existencias, recalcula el costo promedio y precios y muestra «Se ha registrado correctamente la compra». |
| HU-53 | Administrador solicita agregar productos a la compra, ajustar sus unidades y quitarlos antes de guardar | Aparece en la tabla con nombre, costo, cantidad y acciones, y el total se recalcula. |
| HU-54 | Administrador o Vendedor solicita ver las compras realizadas | Veo código, fecha, proveedor, total y estado con etiqueta de color, en orden descendente, paginados, con textos largos truncados. |
| HU-55 | Administrador o Vendedor solicita buscar compras por código, fecha, proveedor o total | Veo los coincidentes en menos de 3 segundos o «No se encontraron resultados». |
| HU-56 | Administrador o Vendedor solicita ver toda la información de una compra | Veo código, proveedor, método de pago, fecha de registro, fecha de compra, productos (nombre, costo, cantidad, subtotal), total y estado. |
| HU-57 | Administrador solicita anular una compra registrada incorrectamente | Su estado pasa a anulada, las existencias se descuentan y veo «Se ha anulado correctamente la compra». |
| HU-58 | Administrador solicita generar el PDF de una compra | Obtengo en menos de 5 segundos un documento con número, fecha, proveedor y productos comprados. |
| HU-59 | Vendedor solicita generar un PDF con las compras de un mes | Descargo un PDF con las compras del periodo y su total en menos de 5 segundos. |

**4.7.3 Requerimientos funcionales**

| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RF-COM-01 | El sistema debe registrar compras con proveedor activo, método de pago, fecha (no futura) y uno o más productos con cantidad y costo unitario, calculando el total. | Alta | HU-52 · HU_60 | Prueba funcional (API) |
| RF-COM-02 | El sistema debe sumar las existencias, registrar los movimientos de inventario y recalcular el costo promedio y los precios de los productos comprados en la misma transacción. | Alta | HU-52 · HU_60 | Prueba funcional (API) |
| RF-COM-03 | El sistema debe permitir agregar, quitar (con confirmación) y ajustar unidades de productos en una compra antes de registrarla, recalculando el total y paginando la tabla. | Alta | HU-53 · HU_61, HU_59 | Prueba funcional (API) |
| RF-COM-04 | El sistema debe impedir modificar los productos de una compra ya registrada. | Alta | HU-53 · HU_61, HU_59 | Prueba funcional (API) |
| RF-COM-05 | El sistema debe listar las compras con código, fecha, proveedor, total y estado, en orden descendente por fecha, paginadas e informando cuando no haya. | Alta | HU-54 · HU_57, HU_65 | Prueba funcional (API) |
| RF-COM-06 | El sistema debe buscar compras por código, fecha, proveedor y total sin distinguir mayúsculas. | Media | HU-55 · HU_58, HU_66 | Prueba funcional (API) |
| RF-COM-07 | El sistema debe mostrar el detalle de la compra con proveedor, método de pago, fechas, productos y total. | Media | HU-56 · HU_62, HU_67 | Prueba de interfaz + API |
| RF-COM-08 | El sistema debe anular compras con confirmación y motivo, cambiando su estado y descontando las existencias en la misma transacción. | Alta | HU-57 · HU_63 | Prueba funcional (API) |
| RF-COM-09 | El sistema debe impedir anulaciones que dejen existencias negativas. | Alta | HU-57 · HU_63 | Prueba funcional (API) |
| RF-COM-10 | El sistema debe generar el PDF de una compra con número, fecha, proveedor, productos y total. | Media | HU-58 · HU_64 | Prueba funcional (API) |
| RF-COM-11 | El sistema debe generar un PDF con las compras de un periodo mensual y su total. | Baja | HU-59 · HU_68 | Prueba funcional (API) |

### 4.8 Clientes

**4.8.1 Descripción y prioridad**

Gestiona la información de los clientes, su tipo (mayorista o detal), su ciudad (para envíos) y el vendedor asignado. **Prioridad: Alta.**

Actores: Administrador, Vendedor. Historias: HU-60, HU-61, HU-62, HU-63, HU-64, HU-65, HU-66. Depende de: 002-gestion-usuarios. Spec: `specs/008-clientes/spec.md`.

**4.8.2 Secuencias de estímulo/respuesta**

| HU | Estímulo del actor | Respuesta del sistema |
|---|---|---|
| HU-60 | Administrador o Vendedor solicita registrar un cliente con su tipo, NIT o documento, contacto y ubicación | Veo el mensaje de registro exitoso. |
| HU-61 | Administrador o Vendedor solicita ver los clientes registrados | Veo razón social o nombre, contacto, documento, correo, teléfono, ciudad, tipo y estado, paginados si superan 10. |
| HU-62 | Administrador o Vendedor solicita buscar clientes por nombre o documento | Los resultados se filtran en tiempo real; si no hay coincidencias, veo un mensaje. |
| HU-63 | Administrador o Vendedor solicita ver toda la información de un cliente | Veo todos sus datos, su crédito (si tiene) y sus últimos pedidos. |
| HU-64 | Administrador o Vendedor solicita actualizar los datos de un cliente | Veo «Datos del cliente actualizados correctamente»; si falla, veo el mensaje de error. |
| HU-65 | Administrador solicita eliminar un cliente sin pedidos | Se elimina y se notifica el resultado. |
| HU-66 | Administrador solicita activar o desactivar un cliente | No puede hacer pedidos ni compras nuevas. |

**4.8.3 Requerimientos funcionales**

| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RF-CLI-01 | El sistema debe registrar clientes con tipo (mayorista o detal), NIT y razón social (para empresas), contacto, documento, correo, teléfono, dirección, ciudad, vendedor asignado y autorización de datos. | Alta | HU-60 · HU_70 | Prueba funcional (API) |
| RF-CLI-02 | El sistema debe exigir NIT y razón social únicos. | Alta | HU-60 · HU_70 | Prueba funcional (API) |
| RF-CLI-03 | El sistema debe listar los clientes con nombre o razón social, contacto, documento, correo, teléfono, ciudad, tipo y estado, paginados, mostrando el mensaje definido ante errores. | Alta | HU-61 · HU_72 | Prueba funcional (API) |
| RF-CLI-04 | El sistema debe buscar clientes por nombre, razón social, NIT o documento filtrando en tiempo real. | Alta | HU-62 · HU_69 | Prueba funcional (API) |
| RF-CLI-05 | El sistema debe mostrar el detalle del cliente con sus datos, crédito y últimos pedidos, con el mensaje de error definido. | Media | HU-63 · HU_71 | Prueba de interfaz + API |
| RF-CLI-06 | El sistema debe permitir editar los datos del cliente validando los campos obligatorios y mostrando los mensajes definidos. | Media | HU-64 · HU_72 | Prueba funcional (API) |
| RF-CLI-07 | El sistema debe eliminar clientes sin pedidos, con confirmación y notificación del resultado. | Baja | HU-65 · HU_73 | Prueba funcional (entorno de pruebas de correo) |
| RF-CLI-08 | El sistema debe cambiar el estado del cliente con un interruptor, impedir operaciones nuevas a los inactivos y advertir cuando tenga pedidos pendientes. | Media | HU-66 · HU_74 | Prueba funcional (API) |

### 4.9 Pedidos

**4.9.1 Descripción y prioridad**

Gestiona los pedidos de los clientes (tomados por la bodega o hechos por el cliente): separación de productos por 24 horas, confirmación, preparación, pago o cargo al crédito, entrega o envío por transportadora, anulación e informes. **Prioridad: Alta.**

Actores: Administrador, Vendedor, Cliente. Historias: HU-67, HU-68, HU-69, HU-70, HU-71, HU-72, HU-73, HU-74, HU-75, HU-76, HU-77, HU-78, HU-79. Depende de: 005-productos, 008-clientes. Spec: `specs/009-pedidos/spec.md`.

**4.9.2 Secuencias de estímulo/respuesta**

| HU | Estímulo del actor | Respuesta del sistema |
|---|---|---|
| HU-67 | Administrador o Vendedor solicita registrar el pedido de un cliente con método de pago y productos | Se crea en estado pendiente con fecha del servidor, precios según el tipo de cliente, los productos quedan separados y veo «Se ha registrado correctamente el pedido». |
| HU-68 | Cliente solicita crear un pedido desde el catálogo | El cliente se autocompleta con mi usuario (no editable) y el pedido se crea pendiente con los productos separados. |
| HU-69 | Administrador, Vendedor o Cliente solicita buscar y agregar productos a un pedido | Aparece en el pedido y el total se recalcula. |
| HU-70 | Cliente, Vendedor o Administrador solicita quitar un producto de un pedido | Se libera su stock separado y se recalcula el total. |
| HU-71 | Administrador o Vendedor solicita llevar el pedido por sus estados (confirmado, preparando, entregado, enviado) | El sistema registra la fecha de confirmación y el vencimiento de pago a 24 horas (si no es a crédito) y lo notifica al cliente. |
| HU-72 | Administrador, Vendedor o Cliente solicita ver los pedidos con su estado | Veo número, cliente, fecha, tipo de pago, total, saldo, estado y vencimiento de pago, en orden descendente, paginados, con textos largos truncados. |
| HU-73 | Administrador, Vendedor o Cliente solicita buscar pedidos por código, fecha, cliente o total | Veo los coincidentes o «No se encontraron resultados». |
| HU-74 | Administrador, Vendedor o Cliente solicita ver la información completa de un pedido | Veo cliente, método de pago, fechas de registro, confirmación y vencimiento, productos (nombre, precio, cantidad, subtotal), total, abonos, saldo, estado y datos de envío. |
| HU-75 | Administrador o Vendedor solicita anular un pedido incorrecto | Su estado pasa a anulado, el stock separado vuelve a la existencia disponible y veo «Se ha anulado correctamente el pedido». |
| HU-76 | Administrador, Vendedor o Cliente solicita generar el PDF de un pedido | Obtengo en menos de 5 segundos un documento de máximo 10 MB con encabezado de la bodega, cliente, productos, total, abonos y saldo. |
| HU-77 | Administrador solicita que el sistema anule los pedidos confirmados sin pago a las 24 horas | El proceso lo anula con motivo «Vencido sin pago», devuelve el stock y notifica al cliente. |
| HU-78 | Vendedor solicita registrar el envío de los pedidos de clientes fuera de Medellín | El pedido pasa a enviado y el cliente recibe la guía por correo. |
| HU-79 | Administrador solicita generar un informe de pedidos por periodo y estado | Veo pedidos por estado, total vendido, anulados por vencimiento y tiempo promedio entre confirmación y entrega, exportable a PDF y Excel. |

**4.9.3 Requerimientos funcionales**

| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RF-PED-01 | El sistema debe registrar pedidos con cliente activo, método de pago, fecha del servidor y productos con cantidad, en estado pendiente por defecto. | Alta | HU-67 · HU_97, HU_120 | Prueba funcional (API) |
| RF-PED-02 | El sistema debe aplicar el precio mayorista o detal según el tipo de cliente y separar las unidades en la misma transacción. | Alta | HU-67 · HU_97, HU_120 | Prueba funcional (API) |
| RF-PED-03 | El sistema debe validar el cupo disponible para pedidos a crédito. | Alta | HU-67 · HU_97, HU_120 | Prueba funcional (API) |
| RF-PED-04 | El sistema debe permitir al Cliente crear pedidos desde el catálogo con su usuario autocompletado, método de pago y productos. | Alta | HU-68 · HU_111 | Prueba funcional (API) |
| RF-PED-05 | El sistema debe notificar al cliente la confirmación del pedido con el total y el plazo de pago. | Alta | HU-68 · HU_111 | Prueba funcional (entorno de pruebas de correo) |
| RF-PED-06 | El sistema debe agregar productos disponibles a pedidos pendientes o en preparación, actualizando la cantidad si el producto ya está y separando las unidades. | Alta | HU-69 · HU_100, HU_110, HU_124 | Prueba funcional (API) |
| RF-PED-07 | El sistema debe exigir cantidades mayores que cero e impedir cambios en pedidos anulados, entregados o enviados. | Alta | HU-69 · HU_100, HU_110, HU_124 | Prueba funcional (API) |
| RF-PED-08 | El sistema debe quitar productos de pedidos pendientes o en preparación, liberando su stock separado y recalculando el total. | Media | HU-70 · HU_114 | Prueba funcional (API) |
| RF-PED-09 | El sistema debe explicar por qué no se puede quitar un producto en los demás estados. | Media | HU-70 · HU_114 | Prueba funcional (API) |
| RF-PED-10 | El sistema debe gestionar los estados del pedido (pendiente → confirmado → preparando → entregado o enviado) mostrando el estado actual y confirmando cada cambio. | Alta | HU-71 · HU_101, HU_123 | Prueba funcional (API) |
| RF-PED-11 | El sistema debe fijar el vencimiento de pago a 24 horas al confirmar pedidos sin crédito. | Alta | HU-71 · HU_101, HU_123 | Prueba funcional (API) |
| RF-PED-12 | El sistema debe impedir entregar o enviar pedidos con saldo pendiente sin crédito y descontar el stock separado al entregar o enviar. | Alta | HU-71 · HU_101, HU_123 | Prueba funcional (entorno de pruebas de correo) |
| RF-PED-13 | El sistema debe registrar transportadora y número de guía de los pedidos enviados y notificarlos al cliente. | Alta | HU-71 · HU_101, HU_123 | Prueba funcional (entorno de pruebas de correo) |
| RF-PED-14 | El sistema debe listar los pedidos con número, cliente, fecha, tipo de pago, total, saldo, estado y vencimiento, en orden descendente y paginados. | Alta | HU-72 · HU_95, HU_121, HU_109 | Prueba funcional (API) |
| RF-PED-15 | El sistema debe mostrar al Cliente solo sus pedidos. | Alta | HU-72 · HU_95, HU_121, HU_109 | Prueba de interfaz + API |
| RF-PED-16 | El sistema debe buscar pedidos por código, fecha, cliente y total sin distinguir mayúsculas, limitando al Cliente a los suyos. | Media | HU-73 · HU_96, HU_122, HU_109 | Prueba funcional (API) |
| RF-PED-17 | El sistema debe mostrar el detalle del pedido con cliente, pago, fechas, productos, total, abonos, saldo, estado y envío. | Media | HU-74 · HU_99, HU_112, HU_125 | Prueba de interfaz + API |
| RF-PED-18 | El sistema debe anular pedidos no entregados con confirmación y motivo, devolviendo el stock separado en la misma transacción. | Alta | HU-75 · HU_98, HU_127 | Prueba funcional (API) |
| RF-PED-19 | El sistema debe dejar los abonos del pedido anulado como saldo a favor o devolución pendiente. | Alta | HU-75 · HU_98, HU_127 | Prueba funcional (API) |
| RF-PED-20 | El sistema debe generar el PDF del pedido en 5 segundos o menos con encabezado, cliente, productos, total, abonos y saldo. | Media | HU-76 · HU_102, HU_113, HU_126 | Prueba funcional (API) |
| RF-PED-21 | El sistema debe anular automáticamente, cada 5 minutos, los pedidos confirmados sin crédito con saldo pendiente cuyo plazo de 24 horas venció, devolviendo el stock y notificando al cliente. | Alta | HU-77 · Inferida (ficha) | Prueba funcional (entorno de pruebas de correo) |
| RF-PED-22 | El sistema debe excluir de la anulación automática los pedidos pagados y los pedidos a crédito. | Alta | HU-77 · Inferida (ficha) | Prueba funcional (API) |
| RF-PED-23 | El sistema debe alertar los pedidos que vencen en las próximas 2 horas. | Alta | HU-77 · Inferida (ficha) | Prueba funcional (API) |
| RF-PED-24 | El sistema debe marcar como envío los pedidos de clientes fuera de Medellín y registrar transportadora, número de guía y valor del flete solo cuando estén pagados o a crédito. | Media | HU-78 · Inferida (ficha) | Prueba funcional (API) |
| RF-PED-25 | El sistema debe generar el informe de pedidos por periodo con totales por estado, anulados por vencimiento y tiempo promedio de entrega, exportable a PDF y Excel. | Baja | HU-79 · Inferida (ficha) | Prueba funcional (API) |

### 4.10 Créditos y abonos

**4.10.1 Descripción y prioridad**

Gestiona la cartera de los mayoristas con crédito (cupo, día de pago acordado, saldo) y los abonos de los clientes a sus pedidos, que reducen el saldo del pedido y, si es a crédito, el del crédito. **Prioridad: Alta.**

Actores: Administrador, Vendedor, Cliente. Historias: HU-80, HU-81, HU-82, HU-83, HU-84, HU-85, HU-86, HU-87, HU-88, HU-89, HU-90, HU-91, HU-92, HU-93, HU-94. Depende de: 008-clientes, 009-pedidos. Spec: `specs/010-creditos-abonos/spec.md`.

**4.10.2 Secuencias de estímulo/respuesta**

| HU | Estímulo del actor | Respuesta del sistema |
|---|---|---|
| HU-80 | Administrador solicita otorgar un crédito a un cliente mayorista con cupo, día de pago y condiciones | El crédito queda habilitado y veo «Se ha registrado correctamente el crédito». |
| HU-81 | Administrador o Vendedor solicita ver los créditos con cupo, saldo, fecha de pago y estado | Veo cliente, cupo, fecha de otorgamiento, saldo, próxima fecha de pago y estado, ordenables por fecha, valor, estado o cliente. |
| HU-82 | Administrador o Vendedor solicita buscar créditos por cliente, código, fecha, estado o cupo | Veo sus créditos. |
| HU-83 | Administrador o Vendedor solicita ver la información completa de un crédito | Veo cliente, cupo, cupo disponible, fecha de emisión, plazo, día de pago, intereses (si aplica), estado, condiciones, pedidos a crédito con su saldo y abonos. |
| HU-84 | Administrador solicita cambiar el estado de un crédito | Queda finalizado y no admite pedidos nuevos a crédito. |
| HU-85 | Administrador solicita anular un crédito | Queda anulado, el cliente no puede hacer pedidos a crédito y su saldo pendiente sigue cobrable. |
| HU-86 | Cliente solicita ver y buscar mis créditos activos y pasados | Veo monto, saldo, fecha de inicio, próxima fecha de pago y estado, del más reciente al más antiguo, y puedo descargar la lista en PDF o Excel. |
| HU-87 | Administrador o Vendedor solicita registrar el pago parcial de un cliente a uno de sus pedidos | Se crea el abono pagado, el saldo del pedido baja a $ 600.000 (y el del crédito si es a crédito) y veo «Se ha realizado correctamente el abono». |
| HU-88 | Cliente solicita reportar un pago parcial de mi pedido con el soporte de la transferencia | Queda pendiente y la bodega recibe la alerta para verificarlo. |
| HU-89 | Administrador, Vendedor o Cliente solicita ver los abonos realizados | Veo código, cliente, pedido, valor abonado, fecha, saldo restante y estado, paginados. |
| HU-90 | Administrador, Vendedor o Cliente solicita buscar abonos por código, cliente, valor, fecha o saldo | Veo los coincidentes en menos de 3 segundos o «No se encontraron resultados». |
| HU-91 | Administrador, Vendedor o Cliente solicita ver la información de un abono | Veo pedido, cliente, método de pago, valor, fecha, soporte, saldo restante del pedido y estado. |
| HU-92 | Administrador solicita anular un abono mal registrado | Pasa a anulado, el saldo del pedido (y del crédito) aumenta en su valor y veo «Se ha anulado correctamente el abono». |
| HU-93 | Administrador, Vendedor o Cliente solicita generar el comprobante de un abono en PDF | Obtengo en menos de 5 segundos un comprobante de máximo 10 MB con código, cliente, pedido, valor, fecha y saldo restante. |
| HU-94 | Administrador o Vendedor solicita ver los créditos cuyo día de pago se acerca o ya pasó con saldo | Los veo con cliente, saldo y fecha, y puedo enviar un recordatorio por correo. |

**4.10.3 Requerimientos funcionales**

| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RF-CRE-01 | El sistema debe permitir solo al Administrador crear créditos para clientes mayoristas activos con cupo, día de pago, fecha de inicio, plazo y condiciones, en estado habilitado. | Alta | HU-80 · HU_85 | Prueba funcional (API) |
| RF-CRE-02 | El sistema debe validar las políticas comerciales (cliente mayorista, un solo crédito habilitado, cupo máximo configurado) antes de crear el crédito. | Alta | HU-80 · HU_85 | Prueba funcional (API) |
| RF-CRE-03 | El sistema debe listar los créditos con cliente, cupo, fecha de otorgamiento, saldo, próxima fecha de pago y estado, ordenables y filtrables. | Alta | HU-81 · HU_83, HU_89 | Prueba funcional (API) |
| RF-CRE-04 | El sistema debe limitar al Vendedor a los créditos de sus clientes asignados. | Alta | HU-81 · HU_83, HU_89 | Prueba funcional (API) |
| RF-CRE-05 | El sistema debe buscar créditos por cliente, código, fecha, estado y cupo aprobado, eligiendo el criterio en un menú y sin distinguir mayúsculas. | Media | HU-82 · HU_84, HU_90 | Prueba funcional (API) |
| RF-CRE-06 | El sistema debe mostrar el detalle del crédito con cupo, cupo disponible, fechas, condiciones, estado, pedidos a crédito y abonos. | Media | HU-83 · HU_86, HU_91 | Prueba de interfaz + API |
| RF-CRE-07 | El sistema debe permitir al Administrador cambiar el estado del crédito (habilitado, vencido, finalizado), con habilitado por defecto, e impedir finalizar créditos con saldo. | Media | HU-84 · HU_87 | Prueba funcional (API) |
| RF-CRE-08 | El sistema debe permitir solo al Administrador anular créditos con motivo, bloqueando nuevos pedidos a crédito y conservando el saldo cobrable. | Media | HU-85 · HU_88 | Prueba funcional (API) |
| RF-CRE-09 | El sistema debe mostrar al Cliente sus créditos ordenados del más reciente al más antiguo, con búsqueda y descarga en PDF o Excel, sin permitir modificaciones. | Media | HU-86 · HU_92, HU_93 | Prueba de interfaz + API |
| RF-CRE-10 | El sistema debe registrar abonos asociados a un pedido con cliente, método de pago, valor (> 0 y ≤ saldo), fecha, soporte y nota crédito opcional, en estado pagado. | Alta | HU-87 · HU_105, HU_130 | Prueba funcional (API) |
| RF-CRE-11 | El sistema debe actualizar en la misma transacción el saldo del pedido y, si es a crédito, el del crédito. | Alta | HU-87 · HU_105, HU_130 | Prueba funcional (API) |
| RF-CRE-12 | El sistema debe generar el comprobante del abono en PDF. | Alta | HU-87 · HU_105, HU_130 | Prueba funcional (API) |
| RF-CRE-13 | El sistema debe permitir al Cliente reportar abonos con soporte para sus pedidos, en estado pendiente. | Media | HU-88 · HU_117 | Prueba funcional (API) |
| RF-CRE-14 | El sistema debe permitir a la bodega verificar (pagado) o rechazar con motivo los abonos pendientes, aplicando al saldo solo los verificados. | Media | HU-88 · HU_117 | Prueba funcional (API) |
| RF-CRE-15 | El sistema debe listar los abonos con código, cliente, pedido, valor, fecha, saldo restante y estado, paginados, limitando al Cliente a los suyos y al Vendedor a los de sus clientes. | Alta | HU-89 · HU_103, HU_115, HU_128 | Prueba funcional (API) |
| RF-CRE-16 | El sistema debe buscar abonos por código, cliente, valor, fecha y saldo restante sin distinguir mayúsculas, respetando la visibilidad por rol. | Media | HU-90 · HU_104, HU_116, HU_129 | Prueba funcional (API) |
| RF-CRE-17 | El sistema debe mostrar el detalle del abono con pedido, cliente, método, valor, fecha, soporte, saldo restante y estado. | Media | HU-91 · HU_106, HU_118, HU_131 | Prueba de interfaz + API |
| RF-CRE-18 | El sistema debe anular abonos con confirmación y motivo, restituyendo el saldo del pedido y del crédito en la misma transacción. | Media | HU-92 · HU_107 | Prueba funcional (API) |
| RF-CRE-19 | El sistema debe generar el comprobante del abono en PDF en 5 segundos o menos. | Media | HU-93 · HU_108, HU_119, HU_132 | Prueba funcional (API) |
| RF-CRE-20 | El sistema debe listar los créditos con día de pago en los próximos 5 días y los vencidos con saldo, permitiendo enviar recordatorios. | Media | HU-94 · Inferida (ficha) | Prueba funcional (entorno de pruebas de correo) |
| RF-CRE-21 | El sistema debe marcar diariamente como vencidos los créditos con saldo después de su día de pago y bloquear sus nuevos pedidos a crédito. | Media | HU-94 · Inferida (ficha) | Prueba funcional (API) |

### 4.11 Ventas

**4.11.1 Descripción y prioridad**

Registra las ventas (venta directa en bodega con pago inmediato o facturación de pedidos pagados), con precios por margen, IVA configurable y comprobante en PDF; permite consultar, anular y exportar las ventas. **Prioridad: Alta.**

Actores: Administrador, Vendedor. Historias: HU-95, HU-96, HU-97, HU-98, HU-99, HU-100, HU-101, HU-102, HU-103. Depende de: 005-productos, 008-clientes, 009-pedidos. Spec: `specs/011-ventas/spec.md`.

**4.11.2 Secuencias de estímulo/respuesta**

| HU | Estímulo del actor | Respuesta del sistema |
|---|---|---|
| HU-95 | Administrador o Vendedor solicita registrar una venta con cliente y productos y emitir el comprobante | El sistema la confirma con código consecutivo, precio detal (margen 25 %), descuenta existencias y genera el comprobante PDF (máximo 10 MB). |
| HU-96 | Administrador o Vendedor solicita agregar productos a la venta antes de finalizarla | El subtotal, el IVA y el total se recalculan automáticamente. |
| HU-97 | Administrador o Vendedor solicita quitar productos de una venta no confirmada | Se retira y se recalculan subtotal, IVA y total. |
| HU-98 | Administrador o Vendedor solicita ver el historial de ventas | Veo código, fecha, cliente, total, método de pago y estado, con filtros por fecha, cliente o estado. |
| HU-99 | Administrador o Vendedor solicita buscar ventas por id, cliente o fecha con filtros combinados | Los resultados se filtran en tiempo real combinando ambos criterios. |
| HU-100 | Administrador solicita generar un PDF con las ventas filtradas | Descargo un archivo de máximo 10 MB con el encabezado de la empresa y su logo, el detalle de las ventas y los totales. |
| HU-101 | Administrador solicita anular una venta con error | Queda anulada con trazabilidad (usuario, fecha, motivo) y las existencias se devuelven. |
| HU-102 | Administrador solicita ver el detalle de las ventas y exportarlas a Excel con los campos que elija | Veo cliente, vendedor, productos, precios, IVA, total, método de pago y estado. |
| HU-103 | Administrador o Vendedor solicita convertir un pedido pagado o a crédito en venta con su comprobante | Se crea la venta confirmada con sus productos y precios, se emite el comprobante y el pedido queda listo para entregar o enviar. |

**4.11.3 Requerimientos funcionales**

| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RF-VEN-01 | El sistema debe registrar ventas con cliente y uno o más productos con cantidades, aplicando el precio según el tipo de cliente. | Alta | HU-95 · HU_81 | Prueba funcional (API) |
| RF-VEN-02 | El sistema debe confirmar la venta descontando existencias y generando el comprobante digital en PDF. | Alta | HU-95 · HU_81 | Prueba funcional (API) |
| RF-VEN-03 | El sistema debe exigir cliente y productos antes de finalizar. | Alta | HU-95 · HU_81 | Prueba funcional (API) |
| RF-VEN-04 | El sistema debe agregar productos con existencia disponible a ventas en proceso, recalculando subtotal, IVA y total. | Alta | HU-96 · HU_79 | Prueba funcional (API) |
| RF-VEN-05 | El sistema debe quitar productos solo de ventas no confirmadas, recalculando subtotal, IVA y total. | Media | HU-97 · HU_80 | Prueba funcional (API) |
| RF-VEN-06 | El sistema debe listar las ventas con código, fecha, cliente, total, método de pago y estado, filtrables por fecha, cliente y estado. | Alta | HU-98 · HU_75 | Prueba funcional (API) |
| RF-VEN-07 | El sistema debe buscar ventas por id, cliente y fecha en tiempo real con filtros combinados. | Media | HU-99 · HU_76 | Prueba funcional (API) |
| RF-VEN-08 | El sistema debe generar un PDF descargable de las ventas filtradas con encabezado y logo de la empresa, de máximo 10 MB. | Media | HU-100 · HU_77 | Prueba funcional (API) |
| RF-VEN-09 | El sistema debe anular ventas con confirmación y motivo, dejando trazabilidad y devolviendo las existencias, solo para usuarios con permiso. | Alta | HU-101 · HU_78 | Prueba funcional (API) |
| RF-VEN-10 | El sistema debe mostrar el detalle de cada venta. | Baja | HU-102 · HU_82 | Prueba de interfaz + API |
| RF-VEN-11 | El sistema debe exportar las ventas filtradas a .xlsx con los campos seleccionados por el usuario, de máximo 10 MB. | Baja | HU-102 · HU_82 | Prueba funcional (API) |
| RF-VEN-12 | El sistema debe crear la venta confirmada a partir de un pedido pagado o a crédito, con sus productos y precios, y emitir el comprobante. | Alta | HU-103 · Inferida (ficha) | Prueba funcional (API) |
| RF-VEN-13 | El sistema debe impedir facturar pedidos con saldo pendiente que no sean a crédito. | Alta | HU-103 · Inferida (ficha) | Prueba funcional (API) |

### 4.12 Desempeño organizacional

**4.12.1 Descripción y prioridad**

Centraliza y muestra los indicadores clave del negocio: ventas comparativas por periodo y vendedor, productos destacados, ventas por categoría, compras, ganancias frente a otros meses y categorías con más existencias. **Prioridad: Media.**

Actores: Administrador. Historias: HU-104, HU-105, HU-106, HU-107. Depende de: 007-compras, 011-ventas. Spec: `specs/012-desempeno/spec.md`.

**4.12.2 Secuencias de estímulo/respuesta**

| HU | Estímulo del actor | Respuesta del sistema |
|---|---|---|
| HU-104 | Administrador solicita comparar las ventas de dos o más periodos y por vendedor | Veo las ventas de cada periodo, la variación porcentual destacada en un gráfico y el detalle por semana. |
| HU-105 | Administrador solicita ver el pareto de los productos más vendidos y su rotación | Veo el pareto (productos que suman el 80 % de las ventas) y la rotación de cada uno en gráfico de columnas, líneas o dispersión. |
| HU-106 | Administrador solicita ver las ventas agrupadas por categoría | Veo un gráfico con cada categoría, las unidades vendidas y el valor, y puedo exportarlo. |
| HU-107 | Administrador solicita ver las compras del periodo, la ganancia frente a meses anteriores y las categorías con más existencias | Veo compras del mes, ganancia bruta (ventas − costo de lo vendido) comparada con los 3 meses anteriores y las categorías ordenadas por unidades en existencia. |

**4.12.3 Requerimientos funcionales**

| ID | Requerimiento | Prioridad | Fuente | Verificación |
|---|---|---|---|---|
| RF-DES-01 | El sistema debe comparar las ventas de dos o más periodos (semana, mes, trimestre o año), opcionalmente por vendedor, mostrando la variación porcentual en un gráfico. | Media | HU-104 · HU_133 | Prueba funcional (API) |
| RF-DES-02 | El sistema debe mostrar el pareto de productos más vendidos y su índice de rotación (unidades vendidas / existencia promedio) en el periodo, con gráficos de columnas, líneas o dispersión. | Media | HU-105 · HU_134 | Prueba de interfaz + API |
| RF-DES-03 | El sistema debe exportar el pareto en PDF por periodo y vendedor. | Media | HU-105 · HU_134 | Prueba funcional (API) |
| RF-DES-04 | El sistema debe mostrar las ventas agrupadas por categoría con unidades y valor en un gráfico filtrable por rango de fechas. | Media | HU-106 · HU_133 | Prueba de interfaz + API |
| RF-DES-05 | El sistema debe mostrar las compras del periodo, la ganancia bruta comparada con los meses anteriores y las categorías con más existencias. | Media | HU-107 · Inferida (ficha) | Prueba de interfaz + API |

## 5. Otros requerimientos no funcionales

### 5.1 Requerimientos de rendimiento

| ID | Requerimiento | Prioridad | Verificación |
|---|---|---|---|
| RNF-REN-01 | Las búsquedas de productos, compras, pedidos, abonos y proveedores deben responder en 3 s o menos (requisito de la matriz) y en 1 s o menos en el percentil 95 con 10 000 productos y 100 000 movimientos (valor de referencia, TBD-06). | Alta | Prueba de carga |
| RNF-REN-02 | Los PDF de pedidos, abonos y compras deben generarse en 5 s o menos y no superar 10 MB; los reportes de ventas en PDF y Excel, 10 MB. | Media | Prueba funcional |
| RNF-REN-03 | El tablero debe cargar en 3 s o menos con un año de ventas. | Media | Prueba de carga |

### 5.2 Requerimientos de seguridad física / safety

| ID | Requerimiento | Prioridad | Verificación |
|---|---|---|---|
| RNF-SAF-01 | El sistema no debe permitir vender, separar ni despachar más unidades que la existencia disponible, porque comprometer mercancía inexistente genera pérdidas y reclamos. | Alta | Prueba funcional |
| RNF-SAF-02 | Ninguna anulación (compra, pedido, venta, abono) debe dejar existencias o saldos inconsistentes: el ajuste de inventario y de cartera ocurre en la misma transacción que la anulación. | Alta | Prueba funcional |

### 5.3 Requerimientos de seguridad informática y privacidad

| ID | Requerimiento | Prioridad | Verificación |
|---|---|---|---|
| RNF-SEG-01 | Toda comunicación en producción debe usar HTTPS con TLS 1.2 o superior. | Alta | Inspección |
| RNF-SEG-02 | Las contraseñas deben almacenarse con bcrypt (costo 10 o mayor), mostrarse siempre enmascaradas y nunca devolverse en respuestas. | Alta | Inspección + prueba |
| RNF-SEG-03 | Todo endpoint, salvo inicio de sesión, registro, recuperación de contraseña y catálogo público, debe exigir un token JWT válido; el token expira a las 8 horas y se invalida al cerrar sesión. | Alta | Prueba funcional |
| RNF-SEG-04 | Cada operación debe verificar en el servidor el permiso del rol y responder 403 con «Acceso denegado» cuando no lo tenga. | Alta | Prueba funcional |
| RNF-SEG-05 | Tras 5 intentos fallidos de inicio de sesión en 15 minutos para un mismo usuario, el sistema debe bloquear nuevos intentos durante 15 minutos. | Alta | Prueba funcional |
| RNF-SEG-06 | Toda entrada debe validarse en el servidor y toda consulta SQL debe ser parametrizada. | Alta | Inspección de código |
| RNF-SEG-07 | El sistema debe registrar en un historial de cambios (usuario, fecha y hora, acción, valores anterior y nuevo) las modificaciones de roles, permisos, categorías, productos (incluidos precios), créditos y las eliminaciones y anulaciones. | Media | Inspección + prueba |
| RNF-PRI-01 | Los formularios de registro de clientes y proveedores deben mostrar el aviso de privacidad y exigir la autorización de tratamiento de datos (Ley 1581 de 2012). | Alta | Prueba de interfaz |
| RNF-PRI-02 | Un Cliente solo ve sus pedidos, créditos y abonos; un Vendedor solo los créditos y abonos de sus clientes asignados. | Alta | Prueba funcional |
| RNF-PRI-03 | El costo de compra y el margen de los productos solo son visibles para roles con permiso «productos.ver_costos». | Media | Prueba funcional |

### 5.4 Atributos de calidad de software

| ID | Requerimiento | Prioridad | Verificación |
|---|---|---|---|
| RNF-USA-01 | La interfaz debe ser usable entre 360 px y 1920 px de ancho sin desplazamiento horizontal (consultas desde el celular). | Alta | Prueba de interfaz |
| RNF-USA-02 | La búsqueda de productos al armar pedidos y ventas debe filtrar mientras se escribe (desde el segundo carácter) y permitir agregar el producto con el teclado. | Alta | Prueba de interfaz |
| RNF-USA-03 | Los mensajes de éxito y error deben usar los textos definidos en las historias y aparecer junto al campo o en una notificación no bloqueante. | Media | Prueba de interfaz |
| RNF-USA-04 | La interfaz debe cumplir criterios básicos de WCAG 2.1 AA: etiquetas asociadas, navegación con teclado, foco visible y contraste mínimo de 4.5:1. | Media | Inspección |
| RNF-CAL-01 | El sistema debe estar disponible el 99 % del tiempo mensual en el horario de la bodega (valor de referencia, TBD-06). | Media | Monitoreo |
| RNF-CAL-02 | Debe existir una copia de seguridad diaria de la base de datos con retención de 30 días. | Media | Inspección |
| RNF-CAL-03 | Cada endpoint debe tener en la colección de pruebas al menos un caso de éxito y uno de error. | Alta | Inspección |

### 5.5 Reglas de negocio

| ID | Regla | Característica | RF que la hacen cumplir |
|---|---|---|---|
| RN-01 | El sistema arranca con los roles base Administrador, Vendedor y Cliente; los roles se crean en estado activo. | ROL | RF-ROL-01, RF-ROL-02, RF-ROL-09, RF-ROL-10 |
| RN-02 | Un rol tiene uno o varios permisos; no se elimina un rol con usuarios asociados; el nombre de rol no se edita si el rol tiene dependencias. | ROL | RF-ROL-01, RF-ROL-02, RF-ROL-03, RF-ROL-04, RF-ROL-05, RF-ROL-11, RF-ROL-12, RF-ROL-13 |
| RN-03 | El correo y el documento son únicos; solo se elimina un usuario sin dependencias y nunca el único Administrador. | USR | RF-USR-01, RF-USR-02, RF-USR-08, RF-USR-09 |
| RN-04 | La contraseña tiene mínimo 8 caracteres con una mayúscula, una minúscula y un signo de puntuación. | ACC | RF-ACC-05, RF-ACC-06, RF-ACC-07 |
| RN-05 | No se elimina una categoría con productos o subcategorías asociados; a una categoría inactiva no se le asocian productos nuevos. | CAT | RF-CAT-08, RF-CAT-09 |
| RN-06 | precio_mayorista = costo_promedio × (1 + margen_mayorista) y precio_detal = costo_promedio × (1 + margen_detal), redondeados a la centena; márgenes por defecto 20 % y 25 %. | PRD | RF-PRD-01, RF-PRD-02, RF-PRD-03, RF-PRD-04, RF-PRD-05, RF-PRD-06, RF-PRD-07 |
| RN-07 | La existencia disponible es stock − stock_reservado y nunca es negativa; todo cambio de stock genera un movimiento de inventario. | PRD | RF-PRD-18, RF-PRD-19, RF-PRD-20, RF-PRD-21, RF-PRD-22 |
| RN-08 | Un producto con compras, pedidos o ventas no se elimina: se inactiva; un producto inactivo no se muestra en el catálogo ni se vende. | PRD | RF-PRD-08, RF-PRD-09, RF-PRD-10, RF-PRD-16, RF-PRD-17 |
| RN-09 | NIT y documento del contacto únicos; NIT y razón social no se modifican si el proveedor tiene compras; solo se modifica un proveedor activo. | PRO | RF-PRO-01, RF-PRO-05 |
| RN-10 | No se elimina un proveedor con compras asociadas. | PRO | RF-PRO-07 |
| RN-11 | Una compra tiene al menos un producto; al registrarla suma existencias y recalcula el costo promedio; al anularla resta las existencias en la misma transacción. | COM | RF-COM-01, RF-COM-02, RF-COM-03, RF-COM-04, RF-COM-08, RF-COM-09 |
| RN-12 | No se anula una compra si sus unidades ya fueron vendidas o separadas y la existencia quedaría negativa. | COM | RF-COM-08, RF-COM-09 |
| RN-13 | NIT y razón social son únicos; un cliente inactivo no puede hacer pedidos ni compras; no se elimina un cliente con pedidos. | CLI | RF-CLI-01, RF-CLI-02, RF-CLI-07, RF-CLI-08 |
| RN-14 | Al crear el pedido los productos se separan (stock reservado); un producto repetido actualiza la cantidad; no se separan más unidades que las disponibles. | PED | RF-PED-01, RF-PED-02, RF-PED-03, RF-PED-06, RF-PED-07 |
| RN-15 | Un pedido confirmado de un cliente sin crédito que no se paga en 24 horas se anula automáticamente y los productos vuelven al stock; si el cliente pagó pero no recogió, el pedido se conserva en bodega. | PED | RF-PED-21, RF-PED-22, RF-PED-23 |
| RN-16 | Solo se agregan o quitan productos en pedidos pendientes o en preparación; no en confirmados con pago, entregados, enviados ni anulados. | PED | RF-PED-06, RF-PED-07, RF-PED-08, RF-PED-09 |
| RN-17 | Los pedidos a crédito suman su total al saldo del crédito del cliente y no tienen vencimiento de 24 horas. | PED | RF-PED-01, RF-PED-02, RF-PED-03, RF-CRE-01, RF-CRE-02 |
| RN-18 | Solo el Administrador otorga créditos y solo a clientes mayoristas activos; un cliente tiene un solo crédito habilitado. | CRE | RF-CRE-01, RF-CRE-02 |
| RN-19 | El saldo del crédito es la suma de los saldos de los pedidos a crédito; el cliente debe tenerlo en cero en su día de pago; si no, el crédito pasa a vencido y no admite pedidos nuevos a crédito. | CRE | RF-CRE-01, RF-CRE-02, RF-CRE-20, RF-CRE-21 |
| RN-20 | Todo abono se asocia a un pedido y no supera su saldo; los abonos registrados por la bodega quedan pagados y los registrados por el cliente quedan pendientes hasta su verificación. | CRE | RF-CRE-10, RF-CRE-11, RF-CRE-12, RF-CRE-13, RF-CRE-14 |
| RN-21 | Anular un abono restituye el saldo del pedido y del crédito en la misma transacción. | CRE | RF-CRE-18 |
| RN-22 | El precio unitario es el del tipo de cliente; el IVA se calcula con la tarifa configurada (TBD-04); el total lo calcula el servidor. | VEN | RF-VEN-01, RF-VEN-02, RF-VEN-03, RF-VEN-04 |
| RN-23 | Solo se agregan o quitan productos de una venta en proceso; al confirmarla se descuentan existencias y se emite el comprobante; al anularla se devuelven. | VEN | RF-VEN-04, RF-VEN-05, RF-VEN-09 |
| RN-24 | Solo el Administrador accede al tablero y a sus reportes; los indicadores excluyen ventas y compras anuladas. | DES | RF-DES-01, RF-DES-02, RF-DES-03, RF-DES-04 |

## 6. Otros requerimientos

### 6.1 Modelo lógico de datos

Entidades y atributos que se desprenden de las historias. Es un modelo **lógico** de referencia para `/speckit.plan` (data-model.md): nombres en snake_case, claves `id_<entidad>` y columnas de auditoría `created_at` / `updated_at` en todas las tablas. El equipo puede ajustarlo en su script SQL siempre que respete las reglas de negocio.

**4.1 Roles y permisos**

*Rol* — Perfil de acceso.

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_rol | INT | PK |
| nombre_rol | VARCHAR(40) | obligatorio, único |
| descripcion | VARCHAR(150) | obligatorio |
| estado | ENUM('activo','inactivo') | por defecto 'activo' |
| created_at | DATETIME |  |
| updated_at | DATETIME |  |
| id_usuario_creador | INT | FK |

*Permiso* — Permiso del catálogo.

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_permiso | INT | PK |
| nombre | VARCHAR(60) | único, solo letras, números, guion bajo y guion medio (p. ej. productos_crear) |
| descripcion | VARCHAR(150) |  |
| estado | ENUM('activo','inactivo') |  |

*RolPermiso* — Permisos del rol.

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_rol | INT | FK |
| id_permiso | INT | FK |
| PK compuesta |  |  |

**4.2 Gestión de usuarios**

*Usuario* — Cuenta de acceso.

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

**4.3 Gestión de acceso**

*TokenRecuperacion* — Enlace de restablecimiento.

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_token | INT | PK |
| id_usuario | INT | FK |
| token_hash | VARCHAR(255) |  |
| expira_en | DATETIME | +30 min |
| usado | BOOLEAN |  |

**4.4 Categorías de productos**

*Categoria* — Clasificación de productos.

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_categoria | INT | PK |
| nombre | VARCHAR(60) | obligatorio, único |
| descripcion | VARCHAR(200) |  |
| id_categoria_padre | INT | FK → Categoria, opcional |
| estado | ENUM('activa','inactiva') |  |
| created_at | DATETIME |  |
| updated_at | DATETIME |  |

*HistorialCategoria* — Versiones anteriores.

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_historial | INT | PK |
| id_categoria | INT | FK |
| nombre_anterior | VARCHAR(60) |  |
| descripcion_anterior | VARCHAR(200) |  |
| id_usuario | INT | FK |
| fecha | DATETIME |  |

**4.5 Productos y existencias**

*Producto* — SKU: referencia + talla + color.

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_producto | INT | PK |
| codigo | VARCHAR(20) | único |
| referencia | VARCHAR(40) |  |
| nombre | VARCHAR(100) | obligatorio |
| descripcion | VARCHAR(300) |  |
| id_categoria | INT | FK, categoría activa |
| talla | VARCHAR(10) |  |
| color | VARCHAR(30) |  |
| costo_promedio | DECIMAL(12,2) | ≥ 0 |
| precio_mayorista | DECIMAL(12,2) | calculado |
| precio_detal | DECIMAL(12,2) | calculado |
| stock | INT | ≥ 0 |
| stock_reservado | INT | ≥ 0 |
| stock_minimo | INT | por defecto 5 |
| estado | ENUM('activo','inactivo') |  |
| motivo_inactivacion | VARCHAR(150) |  |
| created_at | DATETIME |  |

*ImagenProducto* — Foto del producto.

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_imagen | INT | PK |
| id_producto | INT | FK |
| url | VARCHAR(255) |  |
| orden | TINYINT |  |

*MovimientoInventario* — Kardex.

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_movimiento | INT | PK |
| id_producto | INT | FK |
| tipo | ENUM('compra','venta','separacion','liberacion','anulacion','ajuste') |  |
| cantidad | INT |  |
| stock_resultante | INT |  |
| referencia_documento | VARCHAR(30) |  |
| id_usuario | INT | FK |
| fecha | DATETIME |  |
| observacion | VARCHAR(200) |  |

*Parametro* — Configuración de márgenes.

| Atributo | Tipo | Restricciones |
|---|---|---|
| clave | VARCHAR(40) | PK (margen_mayorista, margen_detal, iva) |
| valor | DECIMAL(5,2) |  |

**4.6 Proveedores**

*Proveedor* — Proveedor de mercancía.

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

**4.7 Compras**

*Compra* — Compra a un proveedor.

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_compra | INT | PK |
| codigo | VARCHAR(20) | único, consecutivo |
| id_proveedor | INT | FK, activo |
| metodo_pago | ENUM('efectivo','transferencia','credito_proveedor') |  |
| fecha_compra | DATE | ≤ hoy |
| fecha_registro | DATETIME |  |
| total | DECIMAL(14,2) | > 0, calculado |
| estado | ENUM('registrada','anulada') |  |
| motivo_anulacion | VARCHAR(200) |  |
| id_usuario | INT | FK |

*CompraDetalle* — Producto comprado.

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_detalle | INT | PK |
| id_compra | INT | FK |
| id_producto | INT | FK |
| cantidad | INT | > 0 |
| costo_unitario | DECIMAL(12,2) | > 0 |
| subtotal | DECIMAL(14,2) |  |

**4.8 Clientes**

*Cliente* — Cliente de la bodega.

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

**4.9 Pedidos**

*Pedido* — Pedido de un cliente.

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

*PedidoDetalle* — Producto del pedido.

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_detalle | INT | PK |
| id_pedido | INT | FK |
| id_producto | INT | FK |
| cantidad | INT | > 0 |
| precio_unitario | DECIMAL(12,2) | según tipo de cliente |
| subtotal | DECIMAL(14,2) |  |
| UNIQUE(id_pedido, id_producto) |  |  |

**4.10 Créditos y abonos**

*Credito* — Cartera de un mayorista.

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

*Abono* — Pago parcial.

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

**4.11 Ventas**

*Venta* — Transacción de venta.

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_venta | INT | PK |
| codigo | VARCHAR(20) | consecutivo único |
| id_cliente | INT | FK |
| id_pedido | INT | FK, opcional |
| id_vendedor | INT | FK |
| metodo_pago | ENUM('efectivo','transferencia','credito') |  |
| fecha | DATETIME |  |
| subtotal | DECIMAL(14,2) |  |
| iva | DECIMAL(14,2) |  |
| total | DECIMAL(14,2) |  |
| estado | ENUM('en_proceso','confirmada','anulada') |  |
| motivo_anulacion | VARCHAR(200) |  |

*VentaDetalle* — Producto vendido.

| Atributo | Tipo | Restricciones |
|---|---|---|
| id_detalle | INT | PK |
| id_venta | INT | FK |
| id_producto | INT | FK |
| cantidad | INT | > 0 |
| precio_unitario | DECIMAL(12,2) |  |
| costo_unitario | DECIMAL(12,2) | para margen |
| subtotal | DECIMAL(14,2) |  |

### 6.2 Requerimientos legales

Tratamiento de datos personales de clientes y proveedores conforme a la Ley 1581 de 2012. Los comprobantes de venta tienen numeración consecutiva y no se eliminan.

### 6.3 Internacionalización

Español (Colombia), COP, zona horaria America/Bogota.

### 6.4 Migración de datos

La carga inicial de productos, categorías, clientes, proveedores y existencias desde el programa actual se hará con archivos CSV con la estructura del modelo de datos (sección 6.1); el formato exacto de origen es TBD-05.

## Apéndice A: Glosario

| Término | Definición |
|---|---|
| Producto (SKU) | Combinación de referencia, talla y color con código único, precio y existencia propia. |
| Referencia | Modelo de prenda (p. ej. «Jean slim dama 2045») que agrupa varias tallas y colores. |
| Categoría | Clasificación jerárquica de productos (p. ej. Dama › Jeans). |
| Existencia (stock) | Unidades disponibles de un producto; las separadas en pedidos pendientes no están disponibles. |
| Costo promedio | Costo unitario ponderado por las compras del producto. |
| Cliente mayorista | Cliente que compra por volumen; margen de 20 %; puede tener crédito. |
| Cliente al detal | Cliente ocasional; margen de 25 %. |
| Pedido | Solicitud de productos de un cliente que se separa, se confirma, se paga (o se carga a crédito) y se entrega o envía. |
| Separación (plan separe) | Reserva de los productos de un pedido durante 24 horas mientras el cliente paga. |
| Crédito (cartera) | Cupo otorgado a un mayorista con un día de pago acordado; acumula los pedidos a crédito. |
| Abono | Pago parcial asociado a un pedido; si el pedido es a crédito, reduce el saldo del crédito. |
| Venta | Transacción pagada con comprobante: venta directa en bodega o pedido facturado. |
| Pareto | Análisis de los productos que concentran el 80 % de las ventas. |
| Spec | Especificación de una funcionalidad en formato GitHub spec-kit (`specs/NNN-modulo/spec.md`). |

## Apéndice B: Modelos de análisis

**B.1 Contrato API REST sugerido.** Base `/api/v1`, JSON, sobre de respuesta `{ ok, data, meta, error }`, autenticación Bearer JWT salvo en los endpoints públicos de acceso. Listados con `?page=1&limit=10&q=texto` y filtros propios; `meta` devuelve `{ page, limit, total }`.

*4.1 Roles y permisos*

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

*4.2 Gestión de usuarios*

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

*4.3 Gestión de acceso*

| Método | Ruta | Propósito | HU |
|---|---|---|---|
| POST | `/api/v1/auth/login` | Iniciar sesión | HU-22 |
| POST | `/api/v1/auth/logout` | Cerrar sesión | HU-23 |
| POST | `/api/v1/auth/recuperar` | Recuperar la contraseña | HU-24 |
| POST | `/api/v1/auth/restablecer` | Restablecer la contraseña | HU-25 |
| POST | `/api/v1/auth/registro` | Registrarme como cliente | HU-26 |

*4.4 Categorías de productos*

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

*4.5 Productos y existencias*

| Método | Ruta | Propósito | HU |
|---|---|---|---|
| POST | `/api/v1/productos` | Crear un producto | HU-34 |
| POST | `/api/v1/productos/:id/imagenes` | Registrar (imagenes) | HU-34 |
| PUT | `/api/v1/productos/:id` | Editar un producto | HU-35 |
| PATCH | `/api/v1/productos/:id/estado` | Cambiar el estado de un producto | HU-36 |
| GET | `/api/v1/productos/sin-ventas?meses=6` | Listar o consultar sin ventas | HU-36 |
| GET | `/api/v1/productos?page&limit&categoria&estado` | Listar productos | HU-37 |
| GET | `/api/v1/productos?q` | Buscar productos | HU-38 |
| GET | `/api/v1/productos/:id` | Ver el detalle de un producto | HU-39 |
| GET | `/api/v1/productos/:id/comportamiento?desde&hasta` | Analizar el comportamiento de un producto | HU-40 |
| DELETE | `/api/v1/productos/:id` | Eliminar un producto | HU-41 |
| GET | `/api/v1/productos/existencias-bajas` | Recibir alertas de existencias bajas | HU-42 |
| POST | `/api/v1/productos/:id/ajustes` | Ajustar existencias por inventario físico | HU-43 |
| GET | `/api/v1/productos/:id/movimientos` | Listar o consultar movimientos | HU-43 |
| GET | `/api/v1/catalogo?categoria&talla&color&q` | Consultar el catálogo | HU-44 |

*4.6 Proveedores*

| Método | Ruta | Propósito | HU |
|---|---|---|---|
| POST | `/api/v1/proveedores` | Crear un proveedor | HU-45 |
| GET | `/api/v1/proveedores?page&limit&estado` | Listar proveedores | HU-46 |
| GET | `/api/v1/proveedores?q` | Buscar proveedores | HU-47 |
| GET | `/api/v1/proveedores/:id` | Ver el detalle de un proveedor | HU-48 |
| PUT | `/api/v1/proveedores/:id` | Modificar un proveedor | HU-49 |
| PATCH | `/api/v1/proveedores/:id/estado` | Cambiar el estado de un proveedor | HU-50 |
| DELETE | `/api/v1/proveedores/:id` | Eliminar un proveedor | HU-51 |

*4.7 Compras*

| Método | Ruta | Propósito | HU |
|---|---|---|---|
| POST | `/api/v1/compras` | Crear una compra | HU-52 |
| (parte | `de` | POST /api/v1/compras) | HU-53 |
| GET | `/api/v1/compras?page&limit&estado` | Listar compras | HU-54 |
| GET | `/api/v1/compras?q&proveedor&desde&hasta` | Buscar compras | HU-55 |
| GET | `/api/v1/compras/:id` | Ver el detalle de una compra | HU-56 |
| PATCH | `/api/v1/compras/:id/anulacion` | Anular una compra | HU-57 |
| GET | `/api/v1/compras/:id/pdf` | Generar el PDF de una compra | HU-58 |
| GET | `/api/v1/reportes/compras?mes&formato=pdf` | Generar el PDF de compras de un periodo | HU-59 |

*4.8 Clientes*

| Método | Ruta | Propósito | HU |
|---|---|---|---|
| POST | `/api/v1/clientes` | Agregar un cliente | HU-60 |
| GET | `/api/v1/clientes?page&limit&tipo&estado` | Listar clientes | HU-61 |
| GET | `/api/v1/clientes?q` | Buscar clientes | HU-62 |
| GET | `/api/v1/clientes/:id` | Ver el detalle de un cliente | HU-63 |
| PUT | `/api/v1/clientes/:id` | Editar un cliente | HU-64 |
| DELETE | `/api/v1/clientes/:id` | Eliminar un cliente | HU-65 |
| PATCH | `/api/v1/clientes/:id/estado` | Cambiar el estado de un cliente | HU-66 |

*4.9 Pedidos*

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

*4.10 Créditos y abonos*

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

*4.11 Ventas*

| Método | Ruta | Propósito | HU |
|---|---|---|---|
| POST | `/api/v1/ventas` | Crear una venta | HU-95 |
| PATCH | `/api/v1/ventas/:id/confirmacion` | Actualizar confirmacion | HU-95 |
| GET | `/api/v1/ventas/:id/comprobante.pdf` | Listar o consultar comprobante.pdf | HU-95 |
| POST | `/api/v1/ventas/:id/productos` | Agregar productos a una venta | HU-96 |
| DELETE | `/api/v1/ventas/:id/productos/:idProducto` | Quitar productos de una venta | HU-97 |
| GET | `/api/v1/ventas?page&limit&desde&hasta&cliente&estado` | Listar ventas | HU-98 |
| GET | `/api/v1/ventas?q&cliente&fecha` | Buscar ventas | HU-99 |
| GET | `/api/v1/reportes/ventas?desde&hasta&cliente&formato=pdf` | Generar el PDF de las ventas | HU-100 |
| PATCH | `/api/v1/ventas/:id/anulacion` | Anular una venta | HU-101 |
| GET | `/api/v1/ventas/:id` | Ver el detalle y exportar ventas a Excel | HU-102 |
| GET | `/api/v1/reportes/ventas?formato=xlsx&campos` | Listar o consultar ventas | HU-102 |
| POST | `/api/v1/pedidos/:id/venta` | Facturar un pedido | HU-103 |

*4.12 Desempeño organizacional*

| Método | Ruta | Propósito | HU |
|---|---|---|---|
| GET | `/api/v1/indicadores/ventas-comparativo?periodos&vendedor` | Consultar el reporte comparativo de ventas | HU-104 |
| GET | `/api/v1/indicadores/pareto-productos?desde&hasta&vendedor&formato` | Consultar los productos destacados | HU-105 |
| GET | `/api/v1/indicadores/ventas-categoria?desde&hasta` | Consultar las ventas por categoría | HU-106 |
| GET | `/api/v1/indicadores/compras-ganancias?mes` | Consultar compras, ganancias y existencias | HU-107 |

**B.2 Mapa de pantallas.**

| Característica | Pantalla / componente | HU |
|---|---|---|
| ROL | Configuración › Roles › Nuevo rol | HU-01 |
| ROL | Configuración › Roles › Editar | HU-02 |
| ROL | Configuración › Roles (listado) | HU-03 |
| ROL | Configuración › Roles (buscador) | HU-04 |
| ROL | Configuración › Roles › Detalle | HU-05 |
| ROL | Configuración › Roles (interruptor) | HU-06 |
| ROL | Configuración › Roles (acción Eliminar) | HU-07 |
| ROL | Configuración › Roles › Permisos | HU-08, HU-09 |
| ROL | Configuración › Roles › Permisos (buscador) | HU-10 |
| ROL | Configuración › Roles › Permisos (Retirar) | HU-11 |
| USR | Configuración › Usuarios › Nuevo usuario | HU-12 |
| USR | Configuración › Usuarios (listado) | HU-13 |
| USR | Configuración › Usuarios (buscador) | HU-14 |
| USR | Configuración › Usuarios › Detalle | HU-15 |
| USR | Configuración › Usuarios › Editar | HU-16 |
| USR | Configuración › Usuarios (Cambiar estado) | HU-17 |
| USR | Configuración › Usuarios (Eliminar) | HU-18 |
| USR | Mi perfil | HU-19 |
| USR | Mi perfil › Editar | HU-20 |
| USR | Configuración › Usuarios › Reporte | HU-21 |
| ACC | Inicio de sesión | HU-22 |
| ACC | Menú de usuario › Cerrar sesión | HU-23 |
| ACC | Recuperar contraseña | HU-24 |
| ACC | Restablecer contraseña | HU-25 |
| ACC | Registro de cliente | HU-26 |
| CAT | Categorías › Nueva categoría | HU-27 |
| CAT | Categorías (listado) | HU-28 |
| CAT | Categorías (buscador) | HU-29 |
| CAT | Categorías › Detalle | HU-30 |
| CAT | Categorías › Editar; Categorías › Historial | HU-31 |
| CAT | Categorías (Eliminar) | HU-32 |
| CAT | Categorías (selector de estado) | HU-33 |
| PRD | Productos › Nuevo producto | HU-34 |
| PRD | Productos › Editar | HU-35 |
| PRD | Productos (acción Cambiar estado) | HU-36 |
| PRD | Productos (listado) | HU-37 |
| PRD | Productos (buscador) | HU-38 |
| PRD | Productos › Detalle (modal) | HU-39 |
| PRD | Productos › Detalle › Comportamiento | HU-40 |
| PRD | Productos (Eliminar) | HU-41 |
| PRD | Productos › Existencias bajas; Inicio (alerta) | HU-42 |
| PRD | Productos › Ajustar existencias; Productos › Kardex | HU-43 |
| PRD | Catálogo (público y portal del cliente) | HU-44 |
| PRO | Proveedores › Nuevo proveedor | HU-45 |
| PRO | Proveedores (listado) | HU-46 |
| PRO | Proveedores (buscador) | HU-47 |
| PRO | Proveedores › Detalle | HU-48 |
| PRO | Proveedores › Editar | HU-49 |
| PRO | Proveedores (Cambiar estado) | HU-50 |
| PRO | Proveedores (Eliminar) | HU-51 |
| COM | Compras › Nueva compra | HU-52 |
| COM | Compras › Nueva compra (tabla de productos) | HU-53 |
| COM | Compras (listado) | HU-54 |
| COM | Compras (buscador) | HU-55 |
| COM | Compras › Detalle | HU-56 |
| COM | Compras › Detalle (Anular) | HU-57 |
| COM | Compras › Detalle (PDF) | HU-58 |
| COM | Compras › Reporte del mes | HU-59 |
| CLI | Clientes › Nuevo cliente | HU-60 |
| CLI | Clientes (listado) | HU-61 |
| CLI | Clientes (buscador) | HU-62 |
| CLI | Clientes › Detalle | HU-63 |
| CLI | Clientes › Editar | HU-64 |
| CLI | Clientes (Eliminar) | HU-65 |
| CLI | Clientes (interruptor de estado) | HU-66 |
| PED | Pedidos › Nuevo pedido | HU-67 |
| PED | Portal del cliente › Catálogo › Mi pedido | HU-68 |
| PED | Pedidos › Detalle (Agregar producto) | HU-69 |
| PED | Pedidos › Detalle (Quitar producto) | HU-70 |
| PED | Pedidos › Detalle (selector de estado) | HU-71 |
| PED | Pedidos (listado); Portal del cliente › Mis pedidos | HU-72 |
| PED | Pedidos (buscador) | HU-73 |
| PED | Pedidos › Detalle | HU-74 |
| PED | Pedidos › Detalle (Anular) | HU-75 |
| PED | Pedidos › Detalle (PDF) | HU-76 |
| PED | Inicio (alerta de pedidos por vencer) | HU-77 |
| PED | Pedidos › Detalle (Registrar envío) | HU-78 |
| PED | Pedidos › Informe | HU-79 |
| CRE | Créditos › Nuevo crédito | HU-80 |
| CRE | Créditos (listado) | HU-81 |
| CRE | Créditos (buscador) | HU-82 |
| CRE | Créditos › Detalle (estado de cuenta) | HU-83 |
| CRE | Créditos › Detalle (Cambiar estado) | HU-84 |
| CRE | Créditos › Detalle (Anular) | HU-85 |
| CRE | Portal del cliente › Mis créditos | HU-86 |
| CRE | Pedidos › Detalle (Registrar abono); Créditos › Detalle (Registrar abono) | HU-87 |
| CRE | Portal del cliente › Mis pedidos › Reportar abono; Créditos › Abonos por verificar | HU-88 |
| CRE | Créditos › Abonos; Portal del cliente › Mis abonos | HU-89 |
| CRE | Créditos › Abonos (buscador) | HU-90 |
| CRE | Créditos › Abonos › Detalle | HU-91 |
| CRE | Créditos › Abonos › Detalle (Anular) | HU-92 |
| CRE | Créditos › Abonos › Detalle (PDF) | HU-93 |
| CRE | Créditos › Cartera por vencer | HU-94 |
| VEN | Ventas › Nueva venta | HU-95 |
| VEN | Ventas › Nueva venta (Agregar producto) | HU-96 |
| VEN | Ventas › Nueva venta (Quitar producto) | HU-97 |
| VEN | Ventas (listado) | HU-98 |
| VEN | Ventas (buscador) | HU-99 |
| VEN | Ventas (Exportar PDF) | HU-100 |
| VEN | Ventas › Detalle (Anular) | HU-101 |
| VEN | Ventas › Detalle; Ventas (Exportar Excel) | HU-102 |
| VEN | Pedidos › Detalle (Facturar) | HU-103 |
| DES | Inicio › Tablero (Ventas comparativas) | HU-104 |
| DES | Inicio › Tablero (Productos destacados) | HU-105 |
| DES | Inicio › Tablero (Ventas por categoría) | HU-106 |
| DES | Inicio › Tablero (Compras y ganancias) | HU-107 |

## Apéndice C: Lista TBD

| ID | Sección | Qué falta | Quién debe decidir | Fecha límite |
|---|---|---|---|---|
| TBD-01 | 1.1 | Nombre de la bodega y del aplicativo («xxxx» en la ficha) | Cliente | Antes de la entrega final |
| TBD-02 | 3.3 | Servicio de correo transaccional | Instructor | Sprint del módulo ACC |
| TBD-03 | 1.4 | Facturación electrónica ante la DIAN | Dueña de la bodega | Antes de producción |
| TBD-04 | 4.11 | Régimen tributario e IVA aplicable a las ventas | Dueña de la bodega | Sprint del módulo VEN |
| TBD-05 | 6.4 | Formato de exportación del programa de inventario actual para la migración | Dueña de la bodega | Antes de la puesta en marcha |
| TBD-06 | 5.1, 5.4 | Confirmar metas de rendimiento y disponibilidad (valores de referencia) | Cliente y Product Owner | Antes de las pruebas de aceptación |
| TBD-07 | 4.10 | Política de crédito: cupo máximo, requisitos documentales, intereses por mora (la matriz menciona «reliquidar intereses») | Dueña de la bodega | Sprint del módulo CRE |

## Apéndice D: Matriz de trazabilidad HU → RF → spec

| HU | Historia | Prioridad | RF | Spec | Excel |
|---|---|---|---|---|---|
| HU-01 | Crear un rol | Alta | RF-ROL-01, RF-ROL-02 | `001-roles-permisos` | HU_08 |
| HU-02 | Editar un rol | Alta | RF-ROL-03, RF-ROL-04, RF-ROL-05 | `001-roles-permisos` | HU_09 |
| HU-03 | Listar roles | Media | RF-ROL-06 | `001-roles-permisos` | HU_06 |
| HU-04 | Buscar un rol | Media | RF-ROL-07 | `001-roles-permisos` | HU_07 |
| HU-05 | Ver el detalle de un rol | Media | RF-ROL-08 | `001-roles-permisos` | HU_11 |
| HU-06 | Cambiar el estado de un rol | Alta | RF-ROL-09, RF-ROL-10 | `001-roles-permisos` | HU_12 |
| HU-07 | Eliminar un rol | Media | RF-ROL-11 | `001-roles-permisos` | HU_10 |
| HU-08 | Asociar permisos a un rol | Alta | RF-ROL-12, RF-ROL-13 | `001-roles-permisos` | HU_02 |
| HU-09 | Listar los permisos de un rol | Media | RF-ROL-14, RF-ROL-15 | `001-roles-permisos` | HU_01 |
| HU-10 | Buscar los permisos de un rol | Baja | RF-ROL-16 | `001-roles-permisos` | HU_05 |
| HU-11 | Remover un permiso de un rol | Media | RF-ROL-17 | `001-roles-permisos` | HU_03 |
| HU-12 | Crear usuarios | Alta | RF-USR-01, RF-USR-02 | `002-gestion-usuarios` | HU_17 |
| HU-13 | Listar usuarios | Alta | RF-USR-03 | `002-gestion-usuarios` | HU_15 |
| HU-14 | Buscar usuarios | Media | RF-USR-04 | `002-gestion-usuarios` | HU_16 |
| HU-15 | Ver el detalle de un usuario | Media | RF-USR-05 | `002-gestion-usuarios` | HU_19 |
| HU-16 | Editar un usuario | Media | RF-USR-06 | `002-gestion-usuarios` | HU_18 |
| HU-17 | Cambiar el estado de un usuario | Alta | RF-USR-07 | `002-gestion-usuarios` | HU_21 |
| HU-18 | Eliminar un usuario | Baja | RF-USR-08, RF-USR-09 | `002-gestion-usuarios` | HU_20 |
| HU-19 | Ver mi información | Media | RF-USR-10 | `002-gestion-usuarios` | HU_14 |
| HU-20 | Editar mi información | Media | RF-USR-11 | `002-gestion-usuarios` | HU_13 |
| HU-21 | Generar el reporte de usuarios | Baja | RF-USR-12 | `002-gestion-usuarios` | Inferida (ficha) |
| HU-22 | Iniciar sesión | Alta | RF-ACC-01, RF-ACC-02 | `003-gestion-acceso` | HU_22 |
| HU-23 | Cerrar sesión | Alta | RF-ACC-03 | `003-gestion-acceso` | HU_23 |
| HU-24 | Recuperar la contraseña | Alta | RF-ACC-04 | `003-gestion-acceso` | HU_24 |
| HU-25 | Restablecer la contraseña | Alta | RF-ACC-05 | `003-gestion-acceso` | HU_25 |
| HU-26 | Registrarme como cliente | Alta | RF-ACC-06, RF-ACC-07 | `003-gestion-acceso` | Inferida (ficha) |
| HU-27 | Agregar una categoría | Alta | RF-CAT-01, RF-CAT-02 | `004-categorias` | HU_28 |
| HU-28 | Listar categorías | Alta | RF-CAT-03 | `004-categorias` | HU_26 |
| HU-29 | Buscar categorías | Media | RF-CAT-04 | `004-categorias` | HU_27 |
| HU-30 | Ver el detalle de una categoría | Media | RF-CAT-05 | `004-categorias` | HU_29 |
| HU-31 | Editar una categoría | Media | RF-CAT-06, RF-CAT-07 | `004-categorias` | HU_30 |
| HU-32 | Eliminar una categoría | Media | RF-CAT-08 | `004-categorias` | HU_31 |
| HU-33 | Cambiar el estado de una categoría | Alta | RF-CAT-09 | `004-categorias` | HU_32 |
| HU-34 | Crear un producto | Alta | RF-PRD-01, RF-PRD-02, RF-PRD-03, RF-PRD-04 | `005-productos` | HU_33, HU_40 |
| HU-35 | Editar un producto | Alta | RF-PRD-05, RF-PRD-06, RF-PRD-07 | `005-productos` | HU_34, HU_41 |
| HU-36 | Cambiar el estado de un producto | Alta | RF-PRD-08, RF-PRD-09, RF-PRD-10 | `005-productos` | HU_35, HU_42 |
| HU-37 | Listar productos | Alta | RF-PRD-11, RF-PRD-12 | `005-productos` | HU_36, HU_43 |
| HU-38 | Buscar productos | Alta | RF-PRD-13 | `005-productos` | HU_37, HU_44 |
| HU-39 | Ver el detalle de un producto | Media | RF-PRD-14 | `005-productos` | HU_38 |
| HU-40 | Analizar el comportamiento de un producto | Baja | RF-PRD-15 | `005-productos` | HU_45 |
| HU-41 | Eliminar un producto | Baja | RF-PRD-16, RF-PRD-17 | `005-productos` | HU_39, HU_46 |
| HU-42 | Recibir alertas de existencias bajas | Alta | RF-PRD-18, RF-PRD-19 | `005-productos` | Inferida (ficha) |
| HU-43 | Ajustar existencias por inventario físico | Media | RF-PRD-20, RF-PRD-21, RF-PRD-22 | `005-productos` | Inferida (ficha) |
| HU-44 | Consultar el catálogo | Alta | RF-PRD-23, RF-PRD-24 | `005-productos` | Inferida (ficha) |
| HU-45 | Crear un proveedor | Alta | RF-PRO-01 | `006-proveedores` | HU_49 |
| HU-46 | Listar proveedores | Alta | RF-PRO-02 | `006-proveedores` | HU_47, HU_54 |
| HU-47 | Buscar proveedores | Media | RF-PRO-03 | `006-proveedores` | HU_48, HU_55 |
| HU-48 | Ver el detalle de un proveedor | Media | RF-PRO-04 | `006-proveedores` | HU_52, HU_56 |
| HU-49 | Modificar un proveedor | Media | RF-PRO-05 | `006-proveedores` | HU_50 |
| HU-50 | Cambiar el estado de un proveedor | Media | RF-PRO-06 | `006-proveedores` | HU_53 |
| HU-51 | Eliminar un proveedor | Baja | RF-PRO-07 | `006-proveedores` | HU_51 |
| HU-52 | Crear una compra | Alta | RF-COM-01, RF-COM-02 | `007-compras` | HU_60 |
| HU-53 | Gestionar los productos de la compra | Alta | RF-COM-03, RF-COM-04 | `007-compras` | HU_61, HU_59 |
| HU-54 | Listar compras | Alta | RF-COM-05 | `007-compras` | HU_57, HU_65 |
| HU-55 | Buscar compras | Media | RF-COM-06 | `007-compras` | HU_58, HU_66 |
| HU-56 | Ver el detalle de una compra | Media | RF-COM-07 | `007-compras` | HU_62, HU_67 |
| HU-57 | Anular una compra | Alta | RF-COM-08, RF-COM-09 | `007-compras` | HU_63 |
| HU-58 | Generar el PDF de una compra | Media | RF-COM-10 | `007-compras` | HU_64 |
| HU-59 | Generar el PDF de compras de un periodo | Baja | RF-COM-11 | `007-compras` | HU_68 |
| HU-60 | Agregar un cliente | Alta | RF-CLI-01, RF-CLI-02 | `008-clientes` | HU_70 |
| HU-61 | Listar clientes | Alta | RF-CLI-03 | `008-clientes` | HU_72 |
| HU-62 | Buscar clientes | Alta | RF-CLI-04 | `008-clientes` | HU_69 |
| HU-63 | Ver el detalle de un cliente | Media | RF-CLI-05 | `008-clientes` | HU_71 |
| HU-64 | Editar un cliente | Media | RF-CLI-06 | `008-clientes` | HU_72 |
| HU-65 | Eliminar un cliente | Baja | RF-CLI-07 | `008-clientes` | HU_73 |
| HU-66 | Cambiar el estado de un cliente | Media | RF-CLI-08 | `008-clientes` | HU_74 |
| HU-67 | Crear un pedido (bodega) | Alta | RF-PED-01, RF-PED-02, RF-PED-03 | `009-pedidos` | HU_97, HU_120 |
| HU-68 | Hacer un pedido como cliente | Alta | RF-PED-04, RF-PED-05 | `009-pedidos` | HU_111 |
| HU-69 | Agregar productos al pedido | Alta | RF-PED-06, RF-PED-07 | `009-pedidos` | HU_100, HU_110, HU_124 |
| HU-70 | Quitar un producto del pedido | Media | RF-PED-08, RF-PED-09 | `009-pedidos` | HU_114 |
| HU-71 | Cambiar el estado del pedido | Alta | RF-PED-10, RF-PED-11, RF-PED-12, RF-PED-13 | `009-pedidos` | HU_101, HU_123 |
| HU-72 | Listar pedidos | Alta | RF-PED-14, RF-PED-15 | `009-pedidos` | HU_95, HU_121, HU_109 |
| HU-73 | Buscar pedidos | Media | RF-PED-16 | `009-pedidos` | HU_96, HU_122, HU_109 |
| HU-74 | Ver el detalle de un pedido | Media | RF-PED-17 | `009-pedidos` | HU_99, HU_112, HU_125 |
| HU-75 | Anular un pedido | Alta | RF-PED-18, RF-PED-19 | `009-pedidos` | HU_98, HU_127 |
| HU-76 | Generar el PDF de un pedido | Media | RF-PED-20 | `009-pedidos` | HU_102, HU_113, HU_126 |
| HU-77 | Anular automáticamente los pedidos no pagados en 24 horas | Alta | RF-PED-21, RF-PED-22, RF-PED-23 | `009-pedidos` | Inferida (ficha) |
| HU-78 | Registrar el envío por transportadora | Media | RF-PED-24 | `009-pedidos` | Inferida (ficha) |
| HU-79 | Generar el informe de pedidos | Baja | RF-PED-25 | `009-pedidos` | Inferida (ficha) |
| HU-80 | Crear un crédito | Alta | RF-CRE-01, RF-CRE-02 | `010-creditos-abonos` | HU_85 |
| HU-81 | Listar los créditos | Alta | RF-CRE-03, RF-CRE-04 | `010-creditos-abonos` | HU_83, HU_89 |
| HU-82 | Buscar créditos | Media | RF-CRE-05 | `010-creditos-abonos` | HU_84, HU_90 |
| HU-83 | Ver el detalle de un crédito | Media | RF-CRE-06 | `010-creditos-abonos` | HU_86, HU_91 |
| HU-84 | Cambiar el estado de un crédito | Media | RF-CRE-07 | `010-creditos-abonos` | HU_87 |
| HU-85 | Anular un crédito | Media | RF-CRE-08 | `010-creditos-abonos` | HU_88 |
| HU-86 | Consultar mis créditos | Media | RF-CRE-09 | `010-creditos-abonos` | HU_92, HU_93 |
| HU-87 | Registrar un abono (bodega) | Alta | RF-CRE-10, RF-CRE-11, RF-CRE-12 | `010-creditos-abonos` | HU_105, HU_130 |
| HU-88 | Registrar un abono como cliente | Media | RF-CRE-13, RF-CRE-14 | `010-creditos-abonos` | HU_117 |
| HU-89 | Listar abonos | Alta | RF-CRE-15 | `010-creditos-abonos` | HU_103, HU_115, HU_128 |
| HU-90 | Buscar abonos | Media | RF-CRE-16 | `010-creditos-abonos` | HU_104, HU_116, HU_129 |
| HU-91 | Ver el detalle de un abono | Media | RF-CRE-17 | `010-creditos-abonos` | HU_106, HU_118, HU_131 |
| HU-92 | Anular un abono | Media | RF-CRE-18 | `010-creditos-abonos` | HU_107 |
| HU-93 | Generar el PDF de un abono | Media | RF-CRE-19 | `010-creditos-abonos` | HU_108, HU_119, HU_132 |
| HU-94 | Controlar los vencimientos de cartera | Media | RF-CRE-20, RF-CRE-21 | `010-creditos-abonos` | Inferida (ficha) |
| HU-95 | Crear una venta | Alta | RF-VEN-01, RF-VEN-02, RF-VEN-03 | `011-ventas` | HU_81 |
| HU-96 | Agregar productos a una venta | Alta | RF-VEN-04 | `011-ventas` | HU_79 |
| HU-97 | Quitar productos de una venta | Media | RF-VEN-05 | `011-ventas` | HU_80 |
| HU-98 | Listar ventas | Alta | RF-VEN-06 | `011-ventas` | HU_75 |
| HU-99 | Buscar ventas | Media | RF-VEN-07 | `011-ventas` | HU_76 |
| HU-100 | Generar el PDF de las ventas | Media | RF-VEN-08 | `011-ventas` | HU_77 |
| HU-101 | Anular una venta | Alta | RF-VEN-09 | `011-ventas` | HU_78 |
| HU-102 | Ver el detalle y exportar ventas a Excel | Baja | RF-VEN-10, RF-VEN-11 | `011-ventas` | HU_82 |
| HU-103 | Facturar un pedido | Alta | RF-VEN-12, RF-VEN-13 | `011-ventas` | Inferida (ficha) |
| HU-104 | Consultar el reporte comparativo de ventas | Media | RF-DES-01 | `012-desempeno` | HU_133 |
| HU-105 | Consultar los productos destacados | Media | RF-DES-02, RF-DES-03 | `012-desempeno` | HU_134 |
| HU-106 | Consultar las ventas por categoría | Media | RF-DES-04 | `012-desempeno` | HU_133 |
| HU-107 | Consultar compras, ganancias y existencias | Media | RF-DES-05 | `012-desempeno` | Inferida (ficha) |

## Apéndice E: Equivalencias v1.0 → v2.0

| HU v1.0 | Título v1.0 | HU v2.0 |
|---|---|---|
| HU-01 | Controlar el acceso por rol y permiso | HU-01, HU-08 |
| HU-02 | Dar de alta al equipo de ventas | HU-12 |
| HU-03 | Acceder de forma segura al sistema | HU-22, HU-24, HU-25 |
| HU-04 | Organizar el catálogo por categorías | HU-27, HU-28 |
| HU-05 | Mantener el inventario de productos actualizado | HU-34, HU-35, HU-42 |
| HU-06 | Registrar proveedores de confianza | HU-45 |
| HU-07 | Reponer inventario mediante una compra | HU-52, HU-53 |
| HU-08 | Diferenciar clientes mayoristas y al detal | HU-60 |
| HU-09 | Cerrar una venta con el margen correcto | HU-95, HU-96 |
| HU-10 | Corregir una venta con error | HU-101 |
| HU-11 | Ofrecer crédito a clientes mayoristas frecuentes | HU-80 |
| HU-12 | Registrar abonos a un crédito | HU-87 |
| HU-13 | Consultar mi propio crédito | HU-86 |
| HU-14 | Reservar un pedido por 24 horas | HU-67, HU-77 |

