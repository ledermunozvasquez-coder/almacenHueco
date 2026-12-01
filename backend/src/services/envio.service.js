const ErrorAplicacion = require('../utils/error-aplicacion');
const { pool } = require('../config/base-datos');
const entorno = require('../config/entorno');

/* ========================================================================
   Cliente HTTP nativo con timeout y manejo de errores de API externa
   ======================================================================== */

const http = require('node:http');
const https = require('node:https');

function urlPara(modulo) {
  if (modulo === 'nominatim') {
    return (entorno.externalApiBaseUrl || 'https://nominatim.openstreetmap.org').replace(/\/$/, '');
  }
  if (modulo === 'openrouteservice') {
    return (entorno.openrouteserviceApiUrl || 'https://api.openrouteservice.org').replace(/\/$/, '');
  }
  throw new Error(`Modulo de API externa desconocido: ${modulo}`);
}

function peticionHttp(modulo, path, opciones = {}) {
  return new Promise((resolve, reject) => {
    const base = urlPara(modulo);
    const url = new URL(path, base);
    const esHttps = url.protocol === 'https:';
    const cliente = esHttps ? https : http;

    const timeoutMs = Number(entorno.externalApiTimeoutMs || 10000);
    const temporizador = setTimeout(() => {
      error.abortado = true;
      req.destroy(new Error('Tiempo de agotado esperando respuesta de la API externa'));
    }, timeoutMs);

    let error = null;

    const req = cliente.request({
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: opciones.method || 'GET',
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'almacen-el-hueco-backend/1.0',
        ...(opciones.headers || {}),
      },
    }, (res) => {
      clearTimeout(temporizador);
      let datos = '';
      res.on('data', (fragmento) => { datos += fragmento; });
      res.on('end', () => {
        const status = res.statusCode || 0;
        let cuerpo;
        try {
          cuerpo = datos ? JSON.parse(datos) : null;
        } catch (e) {
          cuerpo = datos;
        }

        if (status >= 500 && status < 600) {
          return reject(new ErrorAplicacion(
            `La API externa de ${modulo} respondio con error ${status}`,
            {
              statusCode: status === 503 ? 503 : 502,
              code: 'API_EXTERNA_NO_DISPONIBLE',
              details: { modulo, status, respuesta: typeof cuerpo === 'string' ? cuerpo.slice(0, 200) : cuerpo },
            }
          ));
        }
        resolve({ status, cuerpo, headers: res.headers });
      });
    });

    req.on('error', (err) => {
      clearTimeout(temporizador);
      if (error && error.abortado) {
        reject(new ErrorAplicacion('Tiempo de agotado esperando respuesta de la API externa', {
          statusCode: 504,
          code: 'API_EXTERNA_TIEMPO_AGOTADO',
          details: { modulo, causa: err.message },
        }));
      } else {
        reject(new ErrorAplicacion('No se pudo comunicar con la API externa', {
          statusCode: 502,
          code: 'API_EXTERNA_NO_DISPONIBLE',
          details: { modulo, causa: err.message },
        }));
      }
    });

    req.end();
  });
}

/* ========================================================================
   Caché en memoria con TTL
   ======================================================================== */

const cache = new Map();

function claveCache(modulo, path, params) {
  return `${modulo}:${path}:${JSON.stringify(params || {})}`;
}

function obtenerDeCache(clave) {
  const entrada = cache.get(clave);
  if (!entrada) return null;
  if (Date.now() > entrada.expiraEn) {
    cache.delete(clave);
    return null;
  }
  return entrada.valor;
}

function guardarEnCache(clave, valor) {
  const ttl = Number(entorno.externalApiCacheTtlMs || 3600000);
  cache.set(clave, { valor, expiraEn: Date.now() + ttl });
}

/* ========================================================================
   Nominatim: geocodificacion
   ======================================================================== */

async function geocodificarDireccion(direccion) {
  if (!direccion || typeof direccion !== 'string' || direccion.trim().length < 3) {
    throw new ErrorAplicacion('La direccion es obligatoria y debe tener al menos 3 caracteres', {
      statusCode: 422,
      code: 'VALIDACION_FALLIDA',
      details: { campo: 'direccion' },
    });
  }

  const clave = claveCache('nominatim', '/search', { q: direccion.trim() });
  const cacheado = obtenerDeCache(clave);
  if (cacheado) return { ...cacheado, desde_cache: true };

  const path = `/search?format=json&limit=1&q=${encodeURIComponent(direccion.trim())}`;
  const { status, cuerpo } = await peticionHttp('nominatim', path);

  if (status !== 200 || !Array.isArray(cuerpo) || cuerpo.length === 0) {
    throw new ErrorAplicacion('No se encontraron coordenadas para esa direccion', {
      statusCode: 404,
      code: 'DIRECCION_NO_ENCONTRADA',
      details: { direccion: direccion.trim() },
    });
  }

  const resultado = cuerpo[0];
  const geocodificacion = {
    direccion_entrada: direccion.trim(),
    latitud: parseFloat(resultado.lat),
    longitud: parseFloat(resultado.lon),
    direccion_normalizada: resultado.display_name || resultado.name || direccion.trim(),
    proveedor: 'nominatim',
  };

  if (!Number.isFinite(geocodificacion.latitud) || !Number.isFinite(geocodificacion.longitud)) {
    throw new ErrorAplicacion('La API externa no retorno coordenadas validas', {
      statusCode: 502,
      code: 'API_EXTERNA_NO_DISPONIBLE',
      details: { modulo: 'nominatim', respuesta: resultado },
    });
  }

  guardarEnCache(clave, geocodificacion);
  return { ...geocodificacion, desde_cache: false };
}

/* ========================================================================
   OpenRouteService: distancia y tiempo de ruta
   ======================================================================== */

async function calcularRuta(latOrigen, lngOrigen, latDestino, lngDestino) {
  const clave = claveCache('openrouteservice', '/directions', {
    lat_origen: latOrigen, lng_origen: lngOrigen, lat_destino: latDestino, lng_destino: lngDestino,
  });
  const cacheado = obtenerDeCache(clave);
  if (cacheado) return { ...cacheado, desde_cache: true };

  const coordenadas = `${lngOrigen},${latOrigen};${lngDestino},${latDestino}`;
  const path = `/v2/directions/driving-car?coordinates=${encodeURIComponent(coordenadas)}`;
  const headers = {};

  const apiKey = entorno.openrouteserviceApiKey;
  if (apiKey && apiKey.trim()) {
    headers['Authorization'] = apiKey.trim();
  }

  let respuestaRuta;
  try {
    const { status, cuerpo } = await peticionHttp('openrouteservice', path, { headers });
    if (status !== 200) {
      throw new ErrorAplicacion(`La API de rutas retorno estado ${status}`, {
        statusCode: 502,
        code: 'API_EXTERNA_NO_DISPONIBLE',
        details: { modulo: 'openrouteservice', status },
      });
    }
    respuestaRuta = cuerpo;
  } catch (error) {
    // Si no hay API key, OpenRouteService retorna 403. Usamos fallback haversine.
    if (error.statusCode === 403 && !apiKey) {
      return calcularRutaHaversine(latOrigen, lngOrigen, latDestino, lngDestino, true);
    }
    throw error;
  }

  const features = respuestaRuta && respuestaRuta.features;
  if (!features || features.length === 0) {
    throw new ErrorAplicacion('No se encontro ruta entre origen y destino', {
      statusCode: 404,
      code: 'RUTA_NO_DISPONIBLE',
      details: { origen: { lat: latOrigen, lng: lngOrigen }, destino: { lat: latDestino, lng: lngDestino } },
    });
  }

  const segmento = features[0].properties.segments && features[0].properties.segments[0];
  if (!segmento) {
    throw new ErrorAplicacion('La API de rutas retorno una respuesta invalida', {
      statusCode: 502,
      code: 'API_EXTERNA_NO_DISPONIBLE',
      details: { modulo: 'openrouteservice' },
    });
  }

  // OpenRouteService devuelve distancia en metros y duracion en segundos
  const distanciaMetros = Number(segmento.distance) || 0;
  const duracionSegundos = Number(segmento.duration) || 0;

  const resultado = {
    distancia_km: Math.round((distanciaMetros / 1000) * 100) / 100,
    tiempo_min: Math.round(duracionSegundos / 60),
    proveedor: 'openrouteservice',
    ruta_geometria: features[0].geometry || null,
  };

  if (resultado.distancia_km <= 0) {
    throw new ErrorAplicacion('La distancia calculada es invalida', {
      statusCode: 502,
      code: 'API_EXTERNA_NO_DISPONIBLE',
      details: { modulo: 'openrouteservice' },
    });
  }

  guardarEnCache(clave, resultado);
  return { ...resultado, desde_cache: false };
}

function calcularRutaHaversine(lat1, lon1, lat2, lon2, sinApiKey) {
  const toRad = (g) => g * Math.PI / 180;
  const R = 6371; // km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const distanciaKm = Math.round(2 * R * Math.asin(Math.sqrt(a)) * 100) / 100;
  // Tiempo estimado: velocidad promedio 40 km/h en ciudad
  const tiempoMin = Math.round((distanciaKm / 40) * 60);

  return {
    distancia_km: distanciaKm,
    tiempo_min: tiempoMin,
    proveedor: 'haversine-fallback',
    ruta_geometria: null,
    desde_cache: false,
    aviso: sinApiKey ? 'Calculado sin clave de OpenRouteService (estimacion geodesica)' : undefined,
  };
}

/* ========================================================================
   Costo de flete
   ======================================================================== */

function calcularCostoFlete(distanciaKm) {
  const baseFija = Number(entorno.fleteBaseFija || 5000);
  const costoPorKm = Number(entorno.fleteCostoPorKm || 1200);
  const costo = baseFija + distanciaKm * costoPorKm;
  return Math.round(costo * 100) / 100;
}

/* ========================================================================
   Historial de cotizaciones en MySQL
   ======================================================================== */

const TABLA_COTIZACIONES_PENDIENTE = [
  'CotizacionEnvio',
  'id_cotizacion', 'origen', 'destino', 'lat_origen', 'lng_origen',
  'lat_destino', 'lng_destino', 'distancia_km', 'tiempo_min',
  'costo_flete', 'fecha_consulta', 'id_usuario',
];

function errorEsquemaPendiente() {
  return new ErrorAplicacion(
    'La tabla CotizacionEnvio no existe en schema.sql. Aplique la migracion 007_cotizaciones_envio.sql.',
    {
      statusCode: 501,
      code: 'ESQUEMA_COTIZACIONES_PENDIENTE',
      details: { tabla: 'CotizacionEnvio', migracion: '007_cotizaciones_envio.sql' },
    }
  );
}

async function verificarTablaCotizaciones() {
  try {
    await pool.execute('SELECT 1 FROM CotizacionEnvio LIMIT 1');
    return true;
  } catch (error) {
    return false;
  }
}

function crearServicioEnvio(dependencias = {}) {
  const repo = dependencias.repositorio || null;

  return {
    async geocodificar(direccion) {
      return geocodificarDireccion(direccion);
    },

    async cotizar(origen, destino) {
      if (!origen || typeof origen !== 'string' || origen.trim().length < 3) {
        throw new ErrorAplicacion('El origen es obligatorio y debe tener al menos 3 caracteres', {
          statusCode: 422,
          code: 'VALIDACION_FALLIDA',
          details: { campo: 'origen' },
        });
      }
      if (!destino || typeof destino !== 'string' || destino.trim().length < 3) {
        throw new ErrorAplicacion('El destino es obligatorio y debe tener al menos 3 caracteres', {
          statusCode: 422,
          code: 'VALIDACION_FALLIDA',
          details: { campo: 'destino' },
        });
      }

      const [geoOrigen, geoDestino] = await Promise.all([
        geocodificarDireccion(origen.trim()),
        geocodificarDireccion(destino.trim()),
      ]);

      const ruta = await calcularRuta(
        geoOrigen.latitud, geoOrigen.longitud,
        geoDestino.latitud, geoDestino.longitud
      );

      const costoFlete = calcularCostoFlete(ruta.distancia_km);

      const resultado = {
        origen: origen.trim(),
        destino: destino.trim(),
        lat_origen: geoOrigen.latitud,
        lng_origen: geoOrigen.longitud,
        lat_destino: geoDestino.latitud,
        lng_destino: geoDestino.longitud,
        distancia_km: ruta.distancia_km,
        tiempo_min: ruta.tiempo_min,
        costo_flete: costoFlete,
        proveedor_ruta: ruta.proveedor,
        desde_cache: geoOrigen.desde_cache && geoDestino.desde_cache && ruta.desde_cache,
        aviso: ruta.aviso,
      };

      return resultado;
    },

    async registrarCotizacion({ origen, destino, latOrigen, lngOrigen, latDestino, lngDestino,
      distanciaKm, tiempoMin, costoFlete, idUsuario }) {
      const tieneTabla = await verificarTablaCotizaciones();
      if (!tieneTabla) throw errorEsquemaPendiente();

      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();
        const [resultado] = await connection.execute(
          `INSERT INTO CotizacionEnvio
            (origen, destino, lat_origen, lng_origen, lat_destino, lng_destino,
             distancia_km, tiempo_min, costo_flete, fecha_consulta, id_usuario)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?)`,
          [origen, destino, latOrigen, lngOrigen, latDestino, lngDestino,
           distanciaKm, tiempoMin, costoFlete, idUsuario]
        );
        await connection.commit();
        return { id_cotizacion: resultado.insertId, ...{ origen, destino, distancia_km: distanciaKm, tiempo_min: tiempoMin, costo_flete: costoFlete } };
      } catch (error) {
        await connection.rollback().catch(() => { });
        throw error;
      } finally {
        connection.release();
      }
    },

    async listarCotizaciones({ page = 1, limit = 10 }) {
      const tieneTabla = await verificarTablaCotizaciones();
      if (!tieneTabla) throw errorEsquemaPendiente();

      const pageNum = Math.max(1, Number(page) || 1);
      const limitNum = Math.min(100, Math.max(1, Number(limit) || 10));
      const offset = (pageNum - 1) * limitNum;

      const [filas] = await pool.execute(
        `SELECT id_cotizacion, origen, destino, lat_origen, lng_origen, lat_destino,
                lng_destino, distancia_km, tiempo_min, costo_flete, fecha_consulta, id_usuario
         FROM CotizacionEnvio
         ORDER BY fecha_consulta DESC, id_cotizacion DESC
         LIMIT ? OFFSET ?`,
        [limitNum, offset]
      );
      const [conteo] = await pool.execute('SELECT COUNT(*) AS total FROM CotizacionEnvio');

      return {
        data: filas,
        meta: { page: pageNum, limit: limitNum, total: Number(conteo[0].total) },
      };
    },
  };
}

module.exports = {
  crearServicioEnvio,
  geocodificarDireccion,
  calcularRuta,
  calcularCostoFlete,
  calcularRutaHaversine,
  claveCache,
  obtenerDeCache,
  guardarEnCache,
  cache,
  errorEsquemaPendiente,
  TABLA_COTIZACIONES_PENDIENTE,
};
