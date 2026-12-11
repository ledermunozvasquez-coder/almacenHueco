# Fashion Core — Frontend de Almacén El Hueco

Frontend en **HTML, CSS y JavaScript vanilla** (módulos ES, sin frameworks ni dependencias). Organizado con **Atomic Design** y conectado a la API REST real de `../backend` mediante `fetch`. Hay una vista por spec (001 a 013).

## Requisitos

- Backend en ejecución (`cd ../backend && npm ci && npm run dev`), con la base MySQL preparada. En una instalación nueva ejecute `backend/database/schema.sql` y después `seed.sql` (el esquema ya incluye las migraciones; sobre una base anterior, siga `backend/database/migrations/README.md`).
- En `backend/.env`, el origen del frontend en `CORS_ORIGIN`. Ejemplo: `CORS_ORIGIN=http://localhost:5500`.
- Un servidor estático cualquiera. Los fragmentos de plantilla se cargan con `fetch`, así que **no funciona abriendo el archivo con `file://`**.

## Puesta en marcha

```bash
# 1. Configuración: copie los valores de .env.example en src/config.js (API_URL, etc.)
# 2. Sirva la carpeta FRONTEND en el puerto declarado en CORS_ORIGIN:
npx serve -l 5500 .            # o bien: python -m http.server 5500
# 3. Abra http://localhost:5500/  →  redirige a src/pages/acceso/login.html
```

`src/config.js` es el equivalente de `.env`: el navegador no puede leer archivos `.env`, así que la configuración vive en ese módulo. Esa configuración es pública, así que no ponga secretos en ella. Para cambiar la URL de la API sin editar el archivo, defina `window.FASHION_CORE_CONFIG = { API_URL: '…' }` antes de cargar la página.

## Estructura

```
FRONTEND/
├── index.html                 # redirige al inicio de sesión
├── .env.example               # variables documentadas (se copian a src/config.js)
├── assets/
│   ├── css/fashion-core.css   # tokens del sistema de diseño Fashion Core (colores, tipografía, espaciado)
│   └── images/                # logotipo, banner y fotos de categorías
├── docs/
│   ├── arquitectura.md        # inventario Atomic Design y reglas de construcción
│   ├── pruebas-ui.md          # checklist de pruebas por pantalla (éxito / error / responsive)
│   ├── capturas/              # capturas de éxito y error por pantalla (escritorio y móvil)
│   └── herramientas/          # prueba de humo con Chrome headless + API sin BD
└── src/
    ├── config.js              # URL de la API, tiempo de espera, tamaño de página
    ├── estilos.css            # hoja de entrada: importa tokens + un .css por componente
    ├── atoms/                 # boton, campo-entrada, etiqueta, insignia, avatar, texto
    ├── molecules/             # campo-formulario, alerta, barra-busqueda, paginacion, tarjeta-*, menu-usuario…
    ├── organisms/             # menu-lateral, encabezado, tabla-datos, dialogo, formulario-entidad, barra-filtros…
    ├── templates/             # panel (administración), autenticacion, tienda (catálogo público)
    ├── pages/                 # una carpeta por vista; cada una con .html + .css + .js
    ├── services/              # ÚNICO lugar con fetch: http.js + un servicio por módulo de la API
    └── utils/                 # dom.js, formulario.js, formato.js, incluir.js, lineas.js
```

Cada átomo, molécula y organismo tiene su `.html` (marcado de referencia o fragmento que se incluye), su `.css` y su `.js`.

## Vistas por spec

| Spec | Vista | Archivo | Roles |
|------|-------|---------|-------|
| 001 Roles y permisos | Roles, asignación de permisos | `src/pages/roles/roles.html` | Administrador |
| 002 Usuarios | Usuarios (CRUD, estado, reporte PDF) | `src/pages/usuarios/usuarios.html` | Administrador |
| 002 Usuarios | Mi perfil | `src/pages/perfil/perfil.html` | Todos |
| 003 Acceso | Login, registro, recuperar y restablecer contraseña | `src/pages/acceso/*.html` | Público |
| 004 Categorías | Categorías, jerarquía, historial y restauración | `src/pages/categorias/categorias.html` | Administrador |
| 005 Productos | Productos, ajustes, imágenes, movimientos, alertas | `src/pages/productos/productos.html` | Administrador, Vendedor* |
| 005 Productos | Catálogo público | `src/pages/catalogo/catalogo.html` | Público |
| 006 Proveedores | Proveedores | `src/pages/proveedores/proveedores.html` | Administrador (escritura), Vendedor (lectura) |
| 007 Compras | Compras, detalle, PDF, anulación | `src/pages/compras/compras.html` | Administrador (escritura), Vendedor (lectura) |
| 008 Clientes | Clientes | `src/pages/clientes/clientes.html` | Administrador, Vendedor |
| 009 Pedidos | Pedidos, por vencer, estado, envío, venta | `src/pages/pedidos/pedidos.html` | Administrador, Vendedor, Cliente (los suyos) |
| 010 Créditos y abonos | Créditos y abonos, verificación | `src/pages/creditos/creditos.html` | Administrador, Vendedor, Cliente (los suyos) |
| 011 Ventas | Ventas, detalle, comprobante, anulación | `src/pages/ventas/ventas.html` | Administrador, Vendedor |
| 012 Desempeño | Panel de indicadores | `src/pages/desempeno/desempeno.html` | Administrador |
| 013 Envíos | Cotizador de flete e historial | `src/pages/envios/envios.html` | Administrador, Vendedor |

\* La API exige además el permiso «Gestionar Productos»; si el vendedor no lo tiene, la vista muestra el 403 de la API.

## Autenticación y seguridad

- `POST /auth/login` devuelve el JWT y el usuario. Ambos se guardan en `sessionStorage`, que se borra al cerrar la pestaña.
- Solo `services/sesion.service.js` y `services/http.js` leen el token. Nunca se escribe en el DOM, en la URL ni en la consola: no hay ningún `console.*` en el código. La prueba de humo comprueba además que el HTML final no contiene ningún JWT.
- **Rutas protegidas**: la plantilla `panel` redirige al login si no hay sesión y muestra un bloque **403** si el rol no puede ver la vista. El menú lateral oculta los enlaces que el rol no puede usar, y los botones con `data-roles` se ocultan.
- **401** en cualquier petición autenticada (token vencido, inválido o revocado): se borra la sesión y se redirige a `login.html?motivo=sesion-expirada`.
- **403** de la API: se muestra «No tiene permisos para realizar esta acción (ACCESO_DENEGADO)».
- **Cierre de sesión**: `POST /auth/logout` revoca el `jti` en el servidor y después se limpia la sesión local.

## Reglas de construcción del DOM

- Ningún componente se construye con JavaScript: no hay `innerHTML` con plantillas armadas en JS, ni `createElement` de componentes.
- El único `innerHTML` (`utils/incluir.js`) inserta **fragmentos `.html` fijos** del propio proyecto (plantillas y organismos), cargados por `services/parciales.service.js`.
- Las filas, tarjetas, opciones y líneas repetidas se clonan de un `<template>` escrito en el HTML de la página (`cloneNode`).
- JavaScript solo asigna `textContent`, `value`, `src`, `href`, clases de estado, atributos `aria-*` y `hidden` (bloques de cargando / vacío / error / datos que ya existen en el HTML).

## Pruebas

- Checklist por pantalla, verificado contra la API con base de datos real: [docs/pruebas-ui.md](docs/pruebas-ui.md).
- Prueba de humo adicional que no necesita base de datos:
  ```bash
  cd FRONTEND
  node docs/herramientas/prueba-humo-ui.js . ../backend /tmp/capturas-humo
  ```
  Levanta un servidor estático, la API real **sin MySQL** (puerto 3999) y Chrome headless. Recorre 30 escenarios, en escritorio y móvil, y comprueba que no haya errores de JavaScript ni JWT en el DOM.
