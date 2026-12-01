# Tareas — Spec 013: Cotización de envíos y geocodificación

**Rama**: `013-integracion-envio`

- [x] Crear spec 013 con API externa (Nominatim + OpenRouteService)
- [x] Crear plan.md con variables de entorno, timeout, caché, 502/503/504
- [x] Crear tasks.md con trazabilidad HU-89 a HU-93
- [x] Implementar servicio de API externa (`src/services/envio.service.js`) con node:http, timeout, caché, manejo 502/503/504
- [x] Implementar repository de cotizaciones (`src/repositories/envio.repository.js`) con mysql2/promise parametrizado
- [x] Implementar controlador (`src/controllers/envio.controller.js`) con sobre uniforme {ok, data, meta, error}
- [x] Implementar rutas (`src/routes/envio.routes.js`) con auth JWT y rol Admin/Vendedor
- [x] Implementar validador (`src/middlewares/envio.validator.js`) con express-validator
- [x] Registrar rutas en `src/routes/index.js`
- [x] Agregar variables de entorno a `.env.example`
- [x] Crear migración `backend/database/migraciones/007_cotizaciones_envio.sql`
- [x] Crear pruebas unitarias del servicio (`backend/tests/envio.service.test.js`)
- [x] Crear pruebas de rutas (`backend/tests/envio.routes.test.js`)
- [x] Crear colección Postman (`backend/docs/postman/envio.postman_collection.json`)
- [x] Ejecutar `npm test` y verificar 0 fallos

## HU-89 — Geocodificar una dirección · P1

- [x] Endpoint GET /api/v1/envio/geocodificar?direccion=
- [x] Llamada a Nominatim con timeout y caché
- [x] Respuesta 200 con coordenadas y dirección normalizada
- [x] Respuesta 404 si la dirección no se encuentra
- [x] Respuesta 502/503/504 si la API externa falla

## HU-90 — Cotizar envío entre bodega y cliente · P1

- [x] Endpoint GET /api/v1/envio/cotizar?origen=&destino=
- [x] Geocodificar origen y destino
- [x] Llamada a OpenRouteService (o fallback haversine sin API key)
- [x] Calcular costo de flete = base + distancia × costo_por_km
- [x] Caché por TTL
- [x] Respuesta 200 con distancia, tiempo y costo

## HU-91 — Registrar cotización en un pedido · P2

- [x] Endpoint PATCH /api/v1/pedidos/:id/envio (ya existe en spec 009; se conecta con cotización)
- [x] Validar que el pedido esté pagado o a crédito
- [x] Guardar transportadora, numero_guia, valor_flete

## HU-92 — Historial de cotizaciones · P3

- [x] Endpoint GET /api/v1/envio/cotizaciones?page&limit
- [x] Tabla CotizacionEnvio (migración 007, pendiente de aplicación)
- [x] Respuesta 501 si el esquema no está aplicado

## HU-93 — Consumo en vivo de API externa · P1

- [x] Variables de entorno configuradas en .env.example
- [x] Pruebas contra APIs reales (o mocks que simulan comportamiento real)
- [x] Timeout funcional
