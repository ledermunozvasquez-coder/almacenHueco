# Registro de cambios — Frontend Fashion Core

## [1.1.1] — 2026-12-10

Catálogo:
- Filtro por categoría.
- Datos de ejemplo con las categorías de hombre y mujer (ropa deportiva, accesorios, tenis y ofertas), cada una con productos en blanco, negro, amarillo, azul, verde y rojo, y la categoría «Sorpresas de fin de año».

Revisión de la integración frontend–backend, probada en Chrome contra la API real.

Corregido:
- Envíos: la distancia, el tiempo y el proveedor de la ruta salían vacíos; la pantalla mencionaba OpenRouteService en vez de OSRM; las etiquetas del formulario no se leían.
- API de ventas: confirmar, agregar y quitar productos respondían con el sobre anidado (`data.data`).
- API de productos sin ventas: no devolvía código, referencia, talla ni color.
- API de clientes: la búsqueda no incluía la razón social (spec 008, FR-004).
- Créditos: identificadores HTML duplicados en los filtros de abonos.
- Catálogo: todas las tarjetas mostraban la misma imagen porque la API no enviaba la imagen del producto. Los datos de ejemplo ahora incluyen imagen, talla y color.

Agregado (endpoints de las specs que ninguna pantalla usaba):
- Ventas: agregar y quitar productos de una venta activa (HU-96, HU-97).
- Créditos: registrar recordatorio en Cartera por vencer (HU-94).
- Productos: sugeridos para inactivar por no tener ventas (HU-36).
- Envíos: verificar la dirección de destino (HU-89).
- Desempeño: ganancia bruta del mes y rotación por producto (HU-105, HU-107).

## [1.0.0] — 2026-12-10

### Revisión de integración con el backend

Agregado (pantallas que pedían las specs y faltaban):
- Detalle de rol (con búsqueda y retiro de permisos), usuario, categoría, producto, proveedor, cliente, crédito y abono.
- Ventas por semana en el detalle del producto.
- Reporte mensual de compras, informe de pedidos (PDF y Excel), exportación de ventas (PDF y Excel) y reporte de usuarios en Excel.
- Agregar y quitar productos de un pedido.
- Cartera por vencer.

Corregido:
- Faltaba activar o inactivar roles en la pantalla de Roles.
- Los datos semilla no enlazaban el usuario cliente (`CLIENTE_NO_VINCULADO`).
- Una venta con un total fuera de rango respondía 500; ahora 422 `TOTAL_EXCEDE_LIMITE`.
- La descripción de un rol no se guardaba (en este backend la columna llega con la migración `014_add_estado_rol_y_costo_venta.sql`).
- La anulación de ventas fallaba (422): `confirmar` se enviaba como texto.
- No se podían editar usuarios ni clientes guardados con tipo de documento «Cédula».
- La edición de un cliente no cargaba su tipo (mayorista o detal).
- El formulario de crédito ofrecía clientes que la API rechaza (solo admite mayoristas).
- En móvil, las tablas se veían vacías.
- Los roles sin acceso veían títulos de menú sin enlaces.
- Pantalla de usuarios desbordada en móvil.

### Agregado
- Frontend nuevo en `FRONTEND/`, en HTML/CSS/JS vanilla con Atomic Design y conectado a la API real (`/api/v1`). Reemplaza el prototipo estático `FRONTEND_ACTUALIZADO`, que no consumía la API, tenía datos fijos y simulaba el inicio de sesión.
- Vistas, una por spec:
  - acceso (login, registro, recuperar, restablecer);
  - roles, usuarios y perfil;
  - categorías;
  - productos y catálogo público;
  - proveedores, compras y clientes;
  - pedidos, créditos y abonos, y ventas;
  - panel de desempeño;
  - envíos.
- Capa `services/` como único punto de `fetch`:
  - Añade el token Bearer y desempaqueta `{ ok, data, meta, error }`.
  - Aplica un tiempo de espera.
  - Gestiona 401 (cierra la sesión y redirige) y 403.
- Rutas protegidas por sesión y por rol (plantilla `panel`), menú filtrado por rol y cierre de sesión con revocación (`POST /auth/logout`).
- Errores 422 de la API mostrados junto a cada campo (`details[].campo`) y en la alerta del formulario.
- Estados de cargando, vacío, error y datos en cada listado, con paginación (`meta.page`, `meta.limit`, `meta.total`).
- Descarga de PDF (compras, pedidos, abonos, comprobante de venta y reporte de usuarios) mediante un enlace oculto fijo.
- Envíos (spec 013): mensajes específicos para 502, 503 y 504 del servicio de mapas, indicador «desde caché» y registro de la cotización en el pedido.
- Documentación:
  - `README.md` y `.env.example`;
  - `docs/arquitectura.md`;
  - `docs/pruebas-ui.md`, con el checklist por pantalla;
  - capturas en `docs/capturas/`.
- Herramienta `docs/herramientas/prueba-humo-ui.js`: Chrome headless contra la API sin BD, en 30 escenarios.

### Cambiado (respecto al sistema de diseño del prototipo)
- Los estilos `02-atoms`, `03-molecules`, `04-organisms` y `05-templates` se dividieron en un `.css` por componente (`src/<nivel>/<componente>/<componente>.css`). Los tokens quedaron en `assets/css/fashion-core.css`.
- Se retiró la regla global que centraba todo el texto y partía palabras (`overflow-wrap: anywhere`), porque rompía etiquetas y tablas.
- Ajustes de contraste en superficies oscuras: títulos de diálogos, botones `outline`/`ghost` y botón de menú móvil.
- Se agregó el relleno por defecto de `.atom-button` y la regla `[hidden] { display: none !important; }`.
