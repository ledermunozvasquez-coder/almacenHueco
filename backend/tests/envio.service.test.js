const test = require('node:test');
const assert = require('node:assert/strict');
const ErrorAplicacion = require('../src/utils/error-aplicacion');

// Cargar el servicio despues de configurar el entorno de prueba
process.env.EXTERNAL_API_BASE_URL = 'http://127.0.0.1:0';
process.env.EXTERNAL_API_TIMEOUT_MS = '5000';
process.env.EXTERNAL_API_CACHE_TTL_MS = '60000';
process.env.OSRM_API_URL = 'http://127.0.0.1:0';
process.env.FLETE_BASE_FIJA = '5000';
process.env.FLETE_COSTO_POR_KM = '1200';

const {
  crearServicioEnvio,
  calcularCostoFlete,
  calcularRuta,
  claveCache,
  obtenerDeCache,
  guardarEnCache,
  cache,
} = require('../src/services/envio.service');

// Limpiar la caché antes de cada prueba
test('limpia la caché antes de cada prueba', () => {
  cache.clear();
});

test('calcularCostoFlete: base fija + distancia por km', () => {
  assert.equal(calcularCostoFlete(0), 5000);
  assert.equal(calcularCostoFlete(10), 5000 + 10 * 1200);
  assert.equal(calcularCostoFlete(5.5), 5000 + 5.5 * 1200);
});

test('calcularRuta usa Haversine cuando el servicio de rutas está desactivado', async () => {
  const ruta = await calcularRuta(
    6.2518,
    -75.5636,
    6.2019,
    -75.5718,
    { proveedor: 'haversine' }
  );
  assert.equal(ruta.proveedor, 'haversine');
  assert.ok(ruta.distancia_km > 0);
  assert.ok(ruta.aviso.includes('Haversine'));
});

test('claveCache / obtenerDeCache / guardarEnCache: funcionamiento basico', () => {
  cache.clear();
  const clave = claveCache('nominatim', '/search', { q: 'Calle 10 Medellin' });
  assert.equal(obtenerDeCache(clave), null);

  const valor = { latitud: 6.25, longitud: -75.56 };
  guardarEnCache(clave, valor);
  const recuperado = obtenerDeCache(clave);
  assert.deepEqual(recuperado, valor);
  assert.equal(recuperado.desde_cache, undefined);
});

test('obtenerDeCache: expiracion por TTL', () => {
  cache.clear();
  const clave = 'test:expiracion';
  cache.set(clave, { valor: { x: 1 }, expiraEn: Date.now() - 1000 });
  assert.equal(obtenerDeCache(clave), null);
  assert.equal(cache.has(clave), false);
});

test('el servicio expone geocodificación, cotización e historial', () => {
  const servicio = crearServicioEnvio();
  assert.ok(servicio);
  assert.ok(typeof servicio.geocodificar === 'function');
  assert.ok(typeof servicio.cotizar === 'function');
  assert.ok(typeof servicio.listarCotizaciones === 'function');
});

test('geocodificarDireccion: error de conexion a API externa -> 502', async () => {
  const servicio = crearServicioEnvio({
    peticionNominatim: async () => {
      throw new ErrorAplicacion('No se pudo comunicar con Nominatim', {
        statusCode: 502,
        code: 'API_EXTERNA_NO_DISPONIBLE',
      });
    },
  });
  await assert.rejects(
    servicio.geocodificar('Direccion que no existe en servidor falso'),
    (error) => {
      assert.equal(error.statusCode, 502);
      assert.equal(error.code, 'API_EXTERNA_NO_DISPONIBLE');
      return true;
    }
  );
});

test('geocodificarDireccion: direccion vacia -> 422', async () => {
  const servicio = crearServicioEnvio();
  await assert.rejects(
    servicio.geocodificar(''),
    (error) => {
      assert.equal(error.statusCode, 422);
      assert.equal(error.code, 'VALIDACION_FALLIDA');
      return true;
    }
  );
});

test('cotizar: origen vacio -> 422', async () => {
  const servicio = crearServicioEnvio();
  await assert.rejects(
    servicio.cotizar('', 'Calle 10, Medellin'),
    (error) => {
      assert.equal(error.statusCode, 422);
      assert.equal(error.code, 'VALIDACION_FALLIDA');
      return true;
    }
  );
});

test('cotizar: destino vacio -> 422', async () => {
  const servicio = crearServicioEnvio();
  await assert.rejects(
    servicio.cotizar('Calle 10, Medellin', ''),
    (error) => {
      assert.equal(error.statusCode, 422);
      assert.equal(error.code, 'VALIDACION_FALLIDA');
      return true;
    }
  );
});

test('cotizar: sin servidor externo -> 502 para geocodificacion de origen', async () => {
  const servicio = crearServicioEnvio({
    peticionNominatim: async () => {
      throw new ErrorAplicacion('No se pudo comunicar con Nominatim', {
        statusCode: 502,
        code: 'API_EXTERNA_NO_DISPONIBLE',
      });
    },
  });
  await assert.rejects(
    servicio.cotizar('Calle 10, Medellin', 'Calle 20, Medellin'),
    (error) => {
      assert.equal(error.statusCode, 502);
      assert.equal(error.code, 'API_EXTERNA_NO_DISPONIBLE');
      return true;
    }
  );
});

test('registrarCotizacion: esquema pendiente -> 503 explícito', async () => {
  const servicio = crearServicioEnvio({
    repositorio: {
      async crearCotizacion() {
        throw Object.assign(new Error('missing table'), { code: 'ER_NO_SUCH_TABLE' });
      },
    },
  });
  await assert.rejects(
    servicio.registrarCotizacion({
      origen: 'Calle 10, Medellin',
      destino: 'Calle 20, Medellin',
      latOrigen: 6.2518, lngOrigen: -75.5636,
      latDestino: 6.2019, lngDestino: -75.5718,
      distanciaKm: 5.5, tiempoMin: 10, costoFlete: 11600,
      idUsuario: 1,
    }),
    (error) => {
      assert.equal(error.statusCode, 503);
      assert.equal(error.code, 'ESQUEMA_COTIZACIONES_PENDIENTE');
      return true;
    }
  );
});

test('listarCotizaciones: esquema pendiente -> 503 explícito', async () => {
  const servicio = crearServicioEnvio({
    repositorio: {
      async listarCotizaciones() {
        throw Object.assign(new Error('missing table'), { code: 'ER_NO_SUCH_TABLE' });
      },
    },
  });
  await assert.rejects(
    servicio.listarCotizaciones({ page: 1, limit: 10 }),
    (error) => {
      assert.equal(error.statusCode, 503);
      assert.equal(error.code, 'ESQUEMA_COTIZACIONES_PENDIENTE');
      return true;
    }
  );
});

test('registra la cotización calculada con el id del pedido', async () => {
  let datosPersistidos;
  const servicio = crearServicioEnvio({
    repositorio: {
      async crearCotizacion(datos) {
        datosPersistidos = datos;
        return { id_cotizacion: 22 };
      },
    },
  });
  const resultado = await servicio.registrarCotizacion({
    origen: 'Origen real',
    destino: 'Destino real',
    latOrigen: 6.25,
    lngOrigen: -75.56,
    latDestino: 6.2,
    lngDestino: -75.57,
    distanciaKm: 7.5,
    tiempoMin: 30,
    costoFlete: 14000,
    idUsuario: 4,
    idPedido: 19,
  });

  assert.equal(resultado.id_cotizacion, 22);
  assert.equal(datosPersistidos.idPedido, 19);
  assert.equal(datosPersistidos.idUsuario, 4);
});

test('cotizar usa distancias y duraciones devueltas por los proveedores', async () => {
  const servicio = crearServicioEnvio({
    peticionNominatim: async (path) => {
      const direccion = new URL(path, 'https://nominatim.test').searchParams.get('q');
      return {
        status: 200,
        cuerpo: [{
          lat: direccion === 'Origen test verificado' ? '6.25' : '6.20',
          lon: '-75.56',
          display_name: direccion,
        }],
      };
    },
    peticionHttp: async (modulo, path) => {
      assert.equal(modulo, 'osrm');
      const url = new URL(path, 'https://osrm.test');
      assert.equal(url.pathname, '/route/v1/driving/-75.56,6.25;-75.56,6.2');
      return {
        status: 200,
        cuerpo: {
          code: 'Ok',
          routes: [{ distance: 7500, duration: 1800, geometry: { type: 'LineString', coordinates: [] } }],
        },
      };
    },
  });

  const resultado = await servicio.cotizar(
    'Origen test verificado',
    'Destino test verificado'
  );
  assert.equal(resultado.distancia_km, 7.5);
  assert.equal(resultado.tiempo_min, 30);
  assert.equal(resultado.costo_flete, 14000);
  assert.equal(resultado.proveedor_ruta, 'osrm');
});

test('calcularRuta traduce los errores de OSRM', async () => {
  const casos = [
    [{ status: 429, cuerpo: null }, 503, 'OSRM_LIMITE_SOLICITUDES'],
    [{ status: 400, cuerpo: { code: 'NoRoute' } }, 404, 'RUTA_NO_DISPONIBLE'],
    [{ status: 200, cuerpo: 'no es json' }, 502, 'API_EXTERNA_NO_DISPONIBLE'],
  ];
  for (const [respuesta, statusCode, code] of casos) {
    cache.clear();
    await assert.rejects(
      calcularRuta(6.25, -75.56, 6.2, -75.57, { peticionHttp: async () => respuesta }),
      { statusCode, code }
    );
  }
});
