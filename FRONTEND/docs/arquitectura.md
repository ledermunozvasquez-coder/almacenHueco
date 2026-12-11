# Arquitectura del frontend (Atomic Design)

## Cómo se arma una vista

1. La página (`src/pages/<vista>/<vista>.html`) contiene `<div id="aplicacion" data-incluir="templates/panel/panel.html">`, el contenido propio dentro de `<template id="contenido-pagina">`, las plantillas de fila (`<template id="plantilla-fila">`, etc.) y los `<dialog>` de sus formularios. Todo es HTML fijo.
2. `<vista>.js` llama a `montarPanel({ roles })`, `montarAutenticacion()` o `montarTienda()`. Esa llamada:
   - resuelve los `data-incluir` (fragmentos `.html` fijos de plantillas y organismos, vía `services/parciales.service.js`);
   - comprueba la sesión y el rol (redirección al login o bloque 403);
   - clona `#contenido-pagina` dentro de `[data-slot="contenido"]`.
3. Los organismos reciben los servicios:
   - `crearTablaDatos({ cargar: servicio.listarX })` muestra el bloque correcto: `data-estado="cargando | vacio | error | datos"`;
   - cada fila se clona de su `<template>` y se rellena con `[data-campo]` (y `data-formato` para moneda, fecha, estado…).
4. Los formularios de alta y edición son `<dialog>` del HTML de la página. `crearFormularioEntidad` valida con la API de restricciones del navegador, envía y pinta los 422 por campo.

## Inventario

| Nivel | Componente | Responsabilidad del `.js` |
|-------|------------|---------------------------|
| Átomo | `boton` | Estado de carga accesible (`disabled`, `aria-busy`) |
| Átomo | `campo-entrada` | Marca un control como inválido (`aria-invalid`) |
| Átomo | `etiqueta` | Marca como obligatorias las etiquetas de controles `required` |
| Átomo | `insignia` | Traduce el estado de la API a texto + variante de color |
| Átomo | `avatar` | Iniciales del usuario |
| Átomo | `texto` | Asigna texto con valor de respaldo |
| Molécula | `campo-formulario` | Muestra y limpia el error de un campo |
| Molécula | `alerta` | Alertas de éxito, error o info; traduce `ErrorApi` a mensaje |
| Molécula | `barra-busqueda` | Búsqueda con retardo |
| Molécula | `paginacion` | Texto «Página X de Y», habilita y deshabilita botones |
| Molécula | `tarjeta-indicador` | KPI con tendencia |
| Molécula | `tarjeta-producto` | Tarjeta del catálogo |
| Molécula | `enlace-navegacion` | Oculta enlaces por rol y marca el activo (`aria-current`) |
| Molécula | `menu-usuario` | Nombre y rol, menú desplegable, cerrar sesión |
| Molécula | `grupo-acciones` | Oculta y deshabilita elementos `[data-roles]` no permitidos |
| Organismo | `menu-lateral` | Menú principal; apertura en móvil |
| Organismo | `encabezado` | Título de la vista + menú de usuario (incluye la molécula) |
| Organismo | `tabla-datos` | Listado con estados, paginación y acciones por fila; `crearTablaLocal` pinta las listas de los diálogos de detalle |
| Organismo | `barra-filtros` | Emite los filtros al enviar, cambiar o limpiar |
| Organismo | `dialogo` | Abre y cierra `<dialog>`; confirmación con motivo |
| Organismo | `formulario-entidad` | Envío de formularios con validación y errores de la API |
| Organismo | `cabecera-pagina` | Sincroniza `document.title` con el `<h1>` |
| Organismo | `ficha-entidad` | Detalle etiqueta/valor de un registro |
| Plantilla | `panel` | Menú + encabezado + slot; guardia de sesión y rol |
| Plantilla | `autenticacion` | Tarjeta centrada para el acceso |
| Plantilla | `tienda` | Catálogo público con enlaces según haya sesión |

## Servicios (`src/services`)

- `http.js` es el **único** archivo con `fetch` hacia la API. `ErrorApi` lleva `{ status, code, message, details }`.
- `parciales.service.js` hace el `fetch` de los fragmentos `.html` propios.
- Hay un servicio por módulo de la API: `acceso`, `roles`, `usuarios`, `categorias`, `productos`, `proveedores`, `compras`, `clientes`, `pedidos`, `creditos`, `ventas`, `indicadores`, `envio`.
- `sesion.service.js` gestiona `sessionStorage` (token + usuario).

## Comprobaciones automáticas aplicadas

```bash
grep -rn "fetch(" src --include=*.js | grep -v "^src/services/"   # → vacío
grep -rn "innerHTML" src --include=*.js                           # → solo utils/incluir.js (fragmentos fijos)
grep -rn "console\." src                                          # → vacío
grep -rn "createElement" src                                      # → vacío
```
