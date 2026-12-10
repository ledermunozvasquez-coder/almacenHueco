# Envíos — Spec 013

Las rutas están bajo `/api/v1` y requieren JWT de Administrador o Vendedor.
Las respuestas siguen `{ ok, data, meta, error }`.

## Endpoints

| Método y ruta | Comportamiento |
|---|---|
| `GET /envio/geocodificar?direccion=...` | Geocodifica una dirección con Nominatim. |
| `GET /envio/cotizar?origen=...&destino=...` | Geocodifica ambos puntos, obtiene distancia/duración real de ruta con OSRM y calcula el costo configurado. |
| `GET /envio/cotizaciones?page&limit` | Lista el historial de cotizaciones, incluida su relación opcional con pedido. |
| `POST /pedidos/:id/cotizacion` | Recibe solo direcciones; el servidor calcula coordenadas, ruta y costo antes de guardar la cotización asociada al pedido. No acepta métricas externas provistas por el cliente. |

## Configuración

No se necesita ninguna clave de API. Variables opcionales (ver
`backend/.env.example`): `OSRM_API_URL`, `RUTAS_PROVEEDOR`,
`EXTERNAL_API_BASE_URL`, `EXTERNAL_API_TIMEOUT_MS`,
`EXTERNAL_API_CACHE_TTL_MS`, `FLETE_BASE_FIJA` y `FLETE_COSTO_POR_KM`.

Las fallas de proveedor se responden con 502, 503 o 504. Con
`RUTAS_PROVEEDOR=haversine` se calcula una estimación en línea recta, marcada
con `proveedor_ruta = haversine` y un aviso. Nominatim se consulta de forma
serial con al menos un segundo entre solicitudes y se aplica caché con TTL.

La tabla de historial se crea con `008_create_cotizaciones_envio.sql`. La
migración 009 solo valida `id_pedido`; no debe volver a agregar esa columna.
Aplicar manualmente la secuencia oficial de
[`../database/PLAN_EJECUCION_MIGRACIONES.md`](../database/PLAN_EJECUCION_MIGRACIONES.md)
antes de registrar cotizaciones. Guardar una cotización no marca por sí solo el
pedido como enviado ni agrega el flete a su saldo; la responsabilidad de ese
costo sigue pendiente de definición.

## Pruebas

Desde `backend/`: `node --test tests\\envio.service.test.js
tests\\envio.routes.test.js`. Las pruebas de proveedor usan un servidor HTTP
local simulado. La prueba en vivo con Nominatim y OSRM está en
[`evidencias/envio-spec013.txt`](evidencias/envio-spec013.txt).
