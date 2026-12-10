# Plan tecnico — Spec 013: Cotizacion de envios y geocodificacion

**Rama:** `013-integracion-envio`
**Fuente:** Spec adicional; el SRS v1.0 disponible deja envios fuera de alcance.
**Estado:** implementado y verificado en vivo con Nominatim, OSRM y MySQL.

## Alcance implementado

- Geocodificar con Nominatim, cache y timeout configurable.
- Cotizar distancia, tiempo y costo mediante OSRM.
- Persistir y listar el historial de cotizaciones y asociar una nueva cotizacion
  al pedido.
- Manejar errores de validacion, timeout y disponibilidad externa sin exponer
  credenciales.

Ni Nominatim ni OSRM requieren API key. OSRM reemplaza a OpenRouteService (ver
Clarifications). Con `RUTAS_PROVEEDOR=haversine` se estima la distancia en linea
recta sin consultar el servicio de rutas.

## Rutas reales

| Metodo | Ruta | Comportamiento |
|---|---|---|
| `GET` | `/api/v1/envio/geocodificar?direccion=` | Geocodificar con Nominatim. |
| `GET` | `/api/v1/envio/cotizar?origen=&destino=` | Consultar Nominatim y calcular la ruta con OSRM. |
| `POST` | `/api/v1/pedidos/:id/cotizacion` | Calcular y guardar cotizacion asociada al pedido. Ruta adicional respecto a la tabla sugerida por la Spec. |
| `GET` | `/api/v1/envio/cotizaciones?page&limit` | Leer historial; requiere migracion 008 aplicada. |

`PATCH /api/v1/pedidos/:id/envio` pertenece al flujo de Spec 009 y registra
transportadora, guia y valor de flete; no calcula ni persiste el historial de
cotizacion.

## Configuracion

| Variable | Funcion |
|---|---|
| `EXTERNAL_API_BASE_URL` | URL base de Nominatim. |
| `EXTERNAL_API_TIMEOUT_MS` | Timeout de llamadas externas. |
| `EXTERNAL_API_CACHE_TTL_MS` | TTL de cache de geocodificacion/cotizacion. |
| `OSRM_API_URL` | URL base de OSRM. |
| `RUTAS_PROVEEDOR` | `osrm` (por defecto) o `haversine`. |
| `FLETE_BASE_FIJA` | Componente fijo del calculo del flete. |
| `FLETE_COSTO_POR_KM` | Componente por kilometro. |


## Esquema

La migracion oficial `backend/database/migrations/008_create_cotizaciones_envio.sql`
crea `CotizacionEnvio`, incluyendo una sola columna `id_pedido` y su FK. La
migracion 009 es solo una consulta de validacion y no debe ejecutarse como DDL.
La carpeta `database/migraciones/` es legada y no se usa en la secuencia oficial.

## Verificacion

Pruebas unitarias con mocks de red, pruebas de rutas y una prueba en vivo del
2026-12-10 (cotizacion, cache, asociacion a pedido e historial en MySQL):
`backend/docs/evidencias/envio-spec013.txt`.

## Frontend (Atomic Design, vanilla)

- Vista: `FRONTEND/src/pages/envios/envios.html` (`.html` + `.css` + `.js`), montada con la plantilla `templates/panel` (o `autenticacion` / `tienda` en vistas públicas).
- Datos: servicio de `FRONTEND/src/services/`; `http.js` es el único punto con `fetch`, añade el Bearer y desempaqueta `{ ok, data, meta, error }`.
- Listados: organismo `tabla-datos` (filas clonadas de `<template>`); filtros con `barra-filtros`; altas y ediciones en `<dialog>` fijos con `formulario-entidad`; confirmaciones con `dialogo`.
- Seguridad: ruta protegida por sesión y rol (`montarPanel({ roles })`), botones restringidos con `data-roles`; el JWT no aparece en el DOM ni en la consola.
