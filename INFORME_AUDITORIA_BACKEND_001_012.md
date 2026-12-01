# Informe de auditoría del backend Almacén El Hueco

## Alcance y restricciones

Se continuó sobre el worktree existente y se revisaron las Specs 001–008, su implementación, pruebas disponibles, integración con 009–012, tareas SDD, colección Postman y compatibilidad con Node.js 20. No se desarrolló la Spec 013, no se ejecutaron migraciones, no se modificaron datos de la base de datos y no se realizaron commits, merges ni push.

El worktree ya contenía cambios anteriores y la eliminación de `Script SQL`; esa eliminación se conservó intacta.

## Estado verificado

- **Node.js 20.20.2:** usado mediante `npm exec` para validación; `backend/.nvmrc` especifica `20` y `backend/package.json` declara `engines.node: 20.x`. El Node global de la máquina continúa siendo 24.19.0.
- **Pruebas sin dependencia de MySQL:** 32 suites, 235 pruebas aprobadas en Node 20.
- **Carga de la aplicación:** `src/app` se cargó correctamente en Node 20 con una variable JWT de prueba local.
- **Formato del diff:** `git diff --check` terminó correctamente. Quedó únicamente un aviso de conversión LF/CRLF en `auth.js`.
- **Integración MySQL:** las tres suites de integración de pedidos, créditos/abonos y ventas no se incluyeron en esta ejecución porque dependen de una base de datos que no está disponible. En intentos anteriores, la conexión fue rechazada por credenciales de `root@localhost`; no se cambió la configuración ni se tocaron datos.

## Requisitos implementados o mejorados

### Specs 001–008

- Reportes de usuarios en PDF y Excel con filtros y totales, cubiertos por pruebas mock/de repositorio.
- PDF individual de compra. El estado/total mensual de compras anuladas se mantiene bloqueado porque el esquema no persiste anulaciones.
- Carga local configurable de imágenes de producto, con límites y validación de contenido; guardar sus metadatos depende de la tabla `ImagenProducto`.
- Edición/restauración del historial de categorías mediante transacciones; la disponibilidad real depende de `HistorialCategoria`.
- Correcciones de persistencia/búsqueda de NIT y SQL de clientes/proveedores. Las operaciones que no pueden guardar los campos requeridos ahora se bloquean en vez de devolver éxito aparente.
- El catálogo ya no permite que un visitante elija el precio mayorista desde un parámetro: falta una relación aprobada Usuario–Cliente para determinar el tipo de cliente.
- Los tokens de recuperación no se exponen en una variable global. Los flujos de recuperación/restablecimiento informan el bloqueo cuando faltan persistencia o canal de correo.
- Se corrigieron dos falsos éxitos que podían afectar datos:
  - Cambiar estado de producto ya no modifica `Producto.estado` si no puede persistir el motivo obligatorio.
  - Anular compra ya no revierte existencias sin guardar estado/motivo, lo que habría permitido repetir la anulación. Filtrar compras por estado también devuelve 501 mientras ese estado no exista en la tabla. Ambos comportamientos tienen pruebas específicas.

### Integración y compatibilidad

- Se conservan las correcciones previas de rutas/permisos de usuarios, categorías, clientes, proveedores y productos.
- La aplicación inicia su módulo Express en Node 20; las pruebas cubren rutas y mocks de módulos.
- Los artefactos SDD disponibles en el repositorio son de las Specs 009–012. Sus listas contienen **76 tareas marcadas completas y 86 pendientes**; no se marcaron tareas adicionales sin ejecución comprobable.
- La colección Postman contiene **48 requests** para 009–012 y **0 scripts de prueba**. No cubre 001–008. Newman no está instalado globalmente ni en las dependencias locales.

## Pendientes que requieren esquema o decisión del equipo

No habilitar los comportamientos siguientes hasta que el equipo revise/apruebe el cambio de esquema correspondiente y se pruebe contra una base autorizada:

1. **Entidades/tablas ausentes:** `HistorialCategoria`, `ImagenProducto`, `TokenRecuperacion` e `HistorialCambios`.
2. **Productos:** faltan campos requeridos por la Spec, entre ellos código/SKU, referencia, talla, color, descripción, precios separados y `motivo_inactivacion`. Crear producto completo y cambiar estado no se pueden completar correctamente con el esquema actual.
3. **Proveedores:** faltan campos como razón social, régimen, ciudad, contacto completo y estado. No se puede verificar que esté activo; altas/ediciones/cambio de estado dependientes de esos datos quedan bloqueados.
4. **Clientes y acceso:** faltan campos de ficha solicitados y la relación Usuario–Cliente. El registro de cliente permanece en 501 porque además sigue pendiente la decisión de activación de cuentas nuevas de la Spec 003.
5. **Compras:** faltan `estado`, motivo de anulación, método de pago, fecha de compra y usuario en `Compras`. No están habilitados anulación, filtro por estado ni un reporte mensual fiable que excluya anuladas. El alta de compras también necesita poder verificar proveedor activo.
6. **Recuperación y JWT:** recuperación requiere tabla/token persistente y configuración de correo; hoy responde con bloqueo controlado. La revocación JWT es en memoria y no sobrevive reinicios ni se comparte entre instancias; se requiere definir el mecanismo persistente antes de producción.
7. **Decisiones pendientes en Specs:** no se asumieron reglas para activación de clientes registrados en línea (003) ni para redondeo/fijación manual de precios (005).
8. **Pruebas de integración:** requieren credenciales válidas y una base de pruebas aislada, con autorización explícita para los datos. No ejecutar contra una base productiva.

Los cambios propuestos están documentados en `backend/database/CAMBIOS.md` y `PLAN_MIGRACIONES_PROPUESTAS.md`; siguen pendientes de revisión y ejecución por el equipo.

## Archivos de referencia

- Specs y código de módulos: `001-roles-permisos/` a `008-clientes/` y `backend/src/modules/`.
- Estado de bloqueos: `BLOQUEOS_INTEGRACION_EQUIPO.md`.
- Cambios de esquema propuestos: `backend/database/CAMBIOS.md` y `PLAN_MIGRACIONES_PROPUESTAS.md`.
- Tareas SDD: `009-pedidos/tasks.md`, `010-creditos-abonos/tasks.md`, `011-ventas/tasks.md`, `012-desempeno/tasks.md`.
- Colección Postman: `backend/docs/postman/coleccion-almacen-el-hueco.postman_collection.json`.
