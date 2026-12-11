# Tareas — Spec 013: Cotizacion de envios y geocodificacion

**Estado:** implementado y verificado en vivo.

## HU-89 — Geocodificar una direccion

- [x] Ruta `GET /envio/geocodificar`.
- [x] Validar entrada, llamar a Nominatim, cachear y controlar timeout/errores.
- [x] Probar el comportamiento con mocks.
- [x] Verificar una solicitud real contra Nominatim. (verificado 2026-12-10 en base de pruebas; ver `backend/docs/evidencias/`)

## HU-90 — Cotizar un envio

- [x] Ruta `GET /envio/cotizar`.
- [x] Geocodificar origen/destino y consultar OSRM.
- [x] Calcular costo usando parametros configurados y cache.
- [x] Reemplazar OpenRouteService por OSRM (sin clave) y verificar una respuesta real.
- [x] Con `RUTAS_PROVEEDOR=haversine`, estimar con Haversine e identificarlo en la respuesta (`proveedor_ruta`, `aviso`).

## HU-91 — Asociar cotizacion a pedido

- [x] Ruta adicional `POST /pedidos/:id/cotizacion`, que calcula y guarda
  cotizacion asociada al pedido.
- [x] Mantener `PATCH /pedidos/:id/envio` como ruta separada de Spec 009 para
  registrar transportadora, guia y flete.
- [x] Alinear la tabla de endpoints/criterios de esta Spec con esas dos rutas.
- [x] Verificar la asociacion despues de aplicar migracion 008 en MySQL. (verificado 2026-12-10 en base de pruebas; ver `backend/docs/evidencias/`)

## HU-92 — Historial

- [x] Ruta `GET /envio/cotizaciones` y repositorio parametrizado.
- [x] Migracion oficial 008 crea `id_pedido`; migracion 009 es solo validacion.
- [x] Aplicar migracion 008 manualmente y probar el historial en MySQL. (verificado 2026-12-10 en base de pruebas; ver `backend/docs/evidencias/`)

## HU-93 — Consumo real

- [x] Documentar variables, timeout, cache y manejo de errores.
- [x] Pruebas unitarias con mocks; no se presentan como llamadas reales.
- [x] Probar Nominatim y OSRM reales. (verificado 2026-12-10)
- [x] Adjuntar evidencia real en `backend/docs/evidencias/envio-spec013.txt`.

## Frontend (UI)

- [X] Vista `FRONTEND/src/pages/envios/envios.html` con HTML fijo, estilos propios y lógica en módulo ES.
- [X] Servicio en `FRONTEND/src/services/` (único punto de `fetch`) para los endpoints de la spec.
- [X] Estados cargando / vacío / error / datos y paginación.
- [X] Errores 401/403/422/409 mostrados al usuario; 422 asociado a cada campo.
- [X] Restricción por rol en la ruta y en los botones (`data-roles`).
- [X] Mensajes para 502/503/504 e indicador de caché.
- [X] Prueba de humo en Chrome headless sin errores de JavaScript (`FRONTEND/docs/herramientas/prueba-humo-ui.js`), en escritorio y móvil.

## Revisión de integración frontend–backend

- [X] Corregir la lectura de `data.ruta` (distancia, tiempo y proveedor salían vacíos).
- [X] Verificación de la dirección de destino con `GET /envio/geocodificar` (HU-89).
- [X] Prueba en Chrome contra la API real con MariaDB.
