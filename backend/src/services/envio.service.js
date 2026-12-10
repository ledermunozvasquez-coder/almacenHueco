const ErrorAplicacion = require('../utils/error-aplicacion');
const entorno = require('../config/entorno');
const envioRepository = require('../repositories/envio.repository');

/* ========================================================================
   Cliente HTTP nativo con timeout y manejo de errores de API externa
   ======================================================================== */

const http = require('node:http');
const https = require('node:https');
let ultimaSolicitudNominatim = 0;
let colaNominatim = Promise.resolve();

function urlPara(modulo) {
  if (modulo === 'nominatim') {
    return (entorno.externalApiBaseUrl || 'https://nominatim.openstreetmap.org').replace(/\/$/, '');
  }
  if (modulo === 'osrm') {
    return (entorno.osrmApiUrl || 'https://router.project-osrm.org').replace(/\/$/, '');
  }
  throw new Error(`Modulo de API externa desconocido: ${modulo}`);
}

function peticionHttp(modulo, path, opciones = {}) {
  return new Promise((resolve, reject) => {
    const base = urlPara(modulo);
    // Se concatena para conservar el prefijo que pueda tener la URL base.
    const url = new URL(`${base}${path}`);
    const esHttps = url.protocol === 'https:';
    const cliente = esHttps ? https : http;

    const timeoutMs = Number(entorno.externalApiTimeoutMs || 10000);
    let abortado = false;
    const temporizador = setTimeout(() => {
      abortado = true;
      req.destroy(new Error('Tiempo de agotado esperando respuesta de la API externa'));
    }, timeoutMs);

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
      let datos = '';
      res.on('data', (fragmento) => { datos += fragmento; });
      res.on('end', () => {
        clearTimeout(temporizador);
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
      if (abortado) {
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

async function peticionNominatim(path) {
  let liberar;
  const turnoActual = new Promise((resolve) => { liberar = resolve; });
  const turnoAnterior = colaNominatim;
  colaNominatim = turnoActual;
  await turnoAnterior;
  try {
    const demora = Math.max(0, 1000 - (Date.now() - ultimaSolicitudNominatim));
    if (demora > 0) {
      await new Promise((resolve) => setTimeout(resolve, demora));
    }
    ultimaSolicitudNominatim = Date.now();
    return await peticionHttp('nominatim', path);
  } finally {
    liberar();
  }
}

/* ========================================================================
   Nominatim: geocodificacion
   ======================================================================== */

async function geocodificarDireccion(
  direccion,
  solicitar = peticionNominatim
) {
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
  const { status, cuerpo } = await solicitar(path);

  if (status === 429) {
    throw new ErrorAplicacion('Nominatim limitó temporalmente las solicitudes', {
      statusCode: 503,
      code: 'NOMINATIM_LIMITE_SOLICITUDES',
      details: { modulo: 'nominatim' },
    });
  }
  if (status !== 200) {
    throw new ErrorAplicacion(`Nominatim respondió con estado ${status}`, {
      statusCode: 502,
      code: 'API_EXTERNA_NO_DISPONIBLE',
      details: { modulo: 'nominatim', status },
    });
  }
  if (!Array.isArray(cuerpo) || cuerpo.length === 0) {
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
   OSRM: distancia y tiempo de ruta (sin clave de API)
   ======================================================================== */

async function calcularRuta(
  latOrigen,
  lngOrigen,
  latDestino,
  lngDestino,
  dependencias = {}
) {
  function calcularDistanciaHaversine() {
    const latOrigenRad = latOrigen * Math.PI / 180;
    const latDestinoRad = latDestino * Math.PI / 180;
    const diferenciaLat = (latDestino - latOrigen) * Math.PI / 180;
    const diferenciaLng = (lngDestino - lngOrigen) * Math.PI / 180;
    const valor = Math.sin(diferenciaLat / 2) ** 2
      + Math.cos(latOrigenRad) * Math.cos(latDestinoRad)
      * Math.sin(diferenciaLng / 2) ** 2;
    const distanciaKm = 6371 * 2 * Math.atan2(
      Math.sqrt(valor),
      Math.sqrt(1 - valor)
    );
    return Math.round(distanciaKm * 100) / 100;
  }

  function errorSinDistancia() {
    return new ErrorAplicacion('El origen y el destino deben ser coordenadas distintas', {
      statusCode: 422,
      code: 'RUTA_SIN_DISTANCIA',
    });
  }

  const proveedor = dependencias.proveedor || entorno.rutasProveedor;
  // Modo sin conexion (RUTAS_PROVEEDOR=haversine): estimacion en linea recta.
  if (proveedor === 'haversine') {
    const distanciaKm = calcularDistanciaHaversine();
    if (distanciaKm <= 0) throw errorSinDistancia();
    return {
      distancia_km: distanciaKm,
      tiempo_min: Math.max(1, Math.round(distanciaKm / 40 * 60)),
      proveedor: 'haversine',
      ruta_geometria: null,
      desde_cache: false,
      aviso: 'Ruta estimada por distancia Haversine: el servicio de rutas está desactivado',
    };
  }

  const clave = claveCache('osrm', '/route', {
    lat_origen: latOrigen, lng_origen: lngOrigen, lat_destino: latDestino, lng_destino: lngDestino,
  });
  const cacheado = obtenerDeCache(clave);
  if (cacheado) return { ...cacheado, desde_cache: true };

  // OSRM recibe las coordenadas en orden longitud,latitud, separadas por ';'.
  const path = `/route/v1/driving/${lngOrigen},${latOrigen};${lngDestino},${latDestino}`
    + '?overview=simplified&geometries=geojson';
  const solicitar = dependencias.peticionHttp || peticionHttp;
  const { status, cuerpo } = await solicitar('osrm', path);

  if (status === 429) {
    throw new ErrorAplicacion('OSRM limitó temporalmente las solicitudes', {
      statusCode: 503,
      code: 'OSRM_LIMITE_SOLICITUDES',
      details: { modulo: 'osrm' },
    });
  }
  // OSRM responde 400 con NoRoute o NoSegment cuando no puede unir los puntos.
  if (cuerpo && ['NoRoute', 'NoSegment'].includes(cuerpo.code)) {
    throw new ErrorAplicacion('No se encontro ruta entre origen y destino', {
      statusCode: 404,
      code: 'RUTA_NO_DISPONIBLE',
      details: { origen: { lat: latOrigen, lng: lngOrigen }, destino: { lat: latDestino, lng: lngDestino } },
    });
  }
  const ruta = cuerpo && Array.isArray(cuerpo.routes) ? cuerpo.routes[0] : null;
  if (status !== 200 || !ruta) {
    throw new ErrorAplicacion('El servicio de rutas retorno una respuesta invalida', {
      statusCode: 502,
      code: 'API_EXTERNA_NO_DISPONIBLE',
      details: { modulo: 'osrm', status },
    });
  }

  // OSRM devuelve distancia en metros y duracion en segundos
  const resultado = {
    distancia_km: Math.round((Number(ruta.distance) || 0) / 10) / 100,
    tiempo_min: Math.round((Number(ruta.duration) || 0) / 60),
    proveedor: 'osrm',
    ruta_geometria: ruta.geometry || null,
  };
  if (resultado.distancia_km <= 0) throw errorSinDistancia();

  guardarEnCache(clave, resultado);
  return { ...resultado, desde_cache: false };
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

function errorEsquemaPendiente() {
  return new ErrorAplicacion(
    'La migración 008_create_cotizaciones_envio.sql debe aplicarse antes de guardar cotizaciones.',
    {
      statusCode: 503,
      code: 'ESQUEMA_COTIZACIONES_PENDIENTE',
      details: { tabla: 'CotizacionEnvio', migracion: '008_create_cotizaciones_envio.sql' },
    }
  );
}

function traducirErrorCotizaciones(error) {
  if (error && error.code === 'ER_NO_SUCH_TABLE') {
    throw errorEsquemaPendiente();
  }
  throw error;
}

function crearServicioEnvio(dependencias = {}) {
  const repo = dependencias.repositorio || envioRepository;
  const solicitarNominatim = dependencias.peticionNominatim || peticionNominatim;
  const solicitarRuta = dependencias.peticionHttp || peticionHttp;
  const geocodificar = dependencias.geocodificar
    || ((direccion) => geocodificarDireccion(direccion, solicitarNominatim));
  const calcular = dependencias.calcularRuta
    || ((latOrigen, lngOrigen, latDestino, lngDestino) => calcularRuta(
      latOrigen,
      lngOrigen,
      latDestino,
      lngDestino,
      { proveedor: dependencias.rutasProveedor, peticionHttp: solicitarRuta }
    ));

  return {
    async geocodificar(direccion) {
      return geocodificar(direccion);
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

      const geoOrigen = await geocodificar(origen.trim());
      const geoDestino = await geocodificar(destino.trim());

      const ruta = await calcular(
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
      distanciaKm, tiempoMin, costoFlete, idUsuario, idPedido = null }) {
      try {
        const resultado = await repo.crearCotizacion({
          origen,
          destino,
          latOrigen,
          lngOrigen,
          latDestino,
          lngDestino,
          distanciaKm,
          tiempoMin,
          costoFlete,
          idUsuario,
          idPedido,
        });
        return {
          ...resultado,
          origen,
          destino,
          distancia_km: distanciaKm,
          tiempo_min: tiempoMin,
          costo_flete: costoFlete,
        };
      } catch (error) {
        return traducirErrorCotizaciones(error);
      }
    },

    async listarCotizaciones({ page = 1, limit = 10, idUsuario = null }) {
      const pageNum = Math.max(1, Number(page) || 1);
      const limitNum = Math.min(100, Math.max(1, Number(limit) || 10));
      try {
        return await repo.listarCotizaciones({
          page: pageNum,
          limit: limitNum,
          idUsuario,
        });
      } catch (error) {
        return traducirErrorCotizaciones(error);
      }
    },
  };
}

module.exports = {
  crearServicioEnvio,
  geocodificarDireccion,
  calcularRuta,
  calcularCostoFlete,
  claveCache,
  obtenerDeCache,
  guardarEnCache,
  cache,
  errorEsquemaPendiente,
};
