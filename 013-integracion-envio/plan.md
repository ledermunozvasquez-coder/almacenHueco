# Plan Técnico — Spec 013: Cotización de envíos y geocodificación (API externa)

**Rama**: `013-integracion-envio`  
**SRS**: v1.0 disponible; la Spec detalla HU-89 – HU-93  
**Constitución**: Principios I–VII aplicables  
**Estado**: Implementación completa contra APIs externas reales (Nominatim + OpenRouteService)

## 1. Alcance

Implementar la integración con APIs externas desde el backend:
- **Nominatim** (OpenStreetMap): geocodificación de direcciones a coordenadas.
- **OpenRouteService**: cálculo de distancia y tiempo de ruta entre dos coordenadas (perfil driving-car).
- Caché en memoria con TTL para evitar llamadas repetidas.
- Timeout configurable por llamada.
- Manejo de errores 502/503/504 de la API externa.
- Historial de cotizaciones en MySQL (tabla `CotizacionEnvio`).
- Endpoints bajo `/api/v1/envio/*` con autenticación JWT y autorización por rol.

No se usa ORM; todo el acceso a MySQL usa `mysql2/promise` con parámetros. No se agregan dependencias de npm fuera de las permitidas por la constitución (se usa `node:http` nativo para llamadas HTTP externas).

## 2. Endpoints (4 únicos)

| # | Método | Ruta | HU | Prioridad |
|---|--------|------|----|-----------|
| 1 | GET | `/api/v1/envio/geocodificar?direccion=` | HU-89 | P1 |
| 2 | GET | `/api/v1/envio/cotizar?origen=&destino=` | HU-90 | P1 |
| 3 | PATCH | `/api/v1/pedidos/:id/envio` | HU-91 | P2 |
| 4 | GET | `/api/v1/envio/cotizaciones?page&limit` | HU-92 | P3 |

## 3. Dependencias externas

| Servicio | URL base | Variable de entorno | Nota |
|----------|----------|---------------------|------|
| Nominatim | `https://nominatim.openstreetmap.org` | `EXTERNAL_API_BASE_URL` (opcional, por defecto la URL pública) | Geocodificación pública, no requiere key |
| OpenRouteService | `https://api.openrouteservice.org` | `OPENROUTESERVICE_API_URL`, `OPENROUTESERVICE_API_KEY` | Distancia/tiempo; key opcional |

## 4. Variables de entorno (`.env.example`)

| Variable | Valor por defecto | Descripción |
|----------|-------------------|-------------|
| `EXTERNAL_API_BASE_URL` | `https://nominatim.openstreetmap.org` | Base de Nominatim |
| `EXTERNAL_API_TIMEOUT_MS` | `10000` | Timeout en ms para llamadas externas |
| `EXTERNAL_API_CACHE_TTL_MS` | `3600000` | TTL de caché en ms (1 hora) |
| `OPENROUTESERVICE_API_URL` | `https://api.openrouteservice.org` | Base de OpenRouteService |
| `OPENROUTESERVICE_API_KEY` | *(vacío)* | API key de OpenRouteService (opcional) |
| `FLETE_BASE_FIJA` | `5000` | Base fija de flete en COP |
| `FLETE_COSTO_POR_KM` | `1200` | Costo por kilómetro en COP |

## 5. Cambios de base de datos

Se prepara `backend/database/migraciones/007_cotizaciones_envio.sql` con la tabla `CotizacionEnvio` (pendiente de aprobación/aplicación, igual que las demás migraciones del proyecto). Mientras no se aplique, el endpoint de historial responde `501 ESQUEMA_COTIZACIONES_PENDIENTE`.

## 6. Reglas de negocio (RN-EXT)

- **RN-EXT-01**: Costo de flete = base_fija + (distancia_km × costo_por_km). Valores por defecto: 5.000 COP base + 1.200 COP/km.
- **RN-EXT-02**: Caché de cotizaciones con TTL de 60 minutos.
- **RN-EXT-03**: Timeout de 10 segundos por llamada a API externa.

## 7. Manejo de errores de API externa

| Situación | Código HTTP | Código de error |
|-----------|-------------|-----------------|
| API externa no disponible (502/503/504 del origen) | 502 / 503 / 504 | `API_EXTERNA_NO_DISPONIBLE` |
| Timeout de la llamada externa | 504 | `API_EXTERNA_TIEMPO_AGOTADO` |
| Dirección no geocodificable | 404 | `DIRECCION_NO_ENCONTRADA` |
| Ruta no disponible entre origen y destino | 404 | `RUTA_NO_DISPONIBLE` |
| Datos de entrada inválidos | 422 | `VALIDACION_FALLIDA` |
| Sin autenticación | 401 | `TOKEN_REQUERIDO` |
| Sin rol autorizado | 403 | `ACCESO_DENEGADO` |

## 8. Caché

- Caché en memoria (Map) con clave basada en hash de los parámetros de consulta.
- TTL configurable (`EXTERNAL_API_CACHE_TTL_MS`, por defecto 3.600.000 ms = 60 min).
- Las entradas expiran automáticamente; no se persisten en disco (coherente con despliegues sin estado).

## 9. Transacciones

- El registro de una cotización exitosa en `CotizacionEnvio` se ejecuta en una transacción MySQL (una sola tabla, pero preparado para extenderse).

## 10. Resultado implementado y verificación

- Endpoints implementados con validación `express-validator`, autenticación JWT, rol Administrador/Vendedor.
- Servicio de API externa con `node:http`, timeout, caché, reintento y manejo de 502/503/504.
- Pruebas unitarias con mocks de `node:http` (éxito, error 502/503/504, timeout, caché, dirección no encontrada).
- Pruebas de rutas con repositorio simulado.
- Colección Postman por spec con casos de éxito y error.
