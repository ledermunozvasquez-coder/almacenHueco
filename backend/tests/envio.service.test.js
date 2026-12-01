const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

// Cargar el servicio despues de configurar el entorno de prueba
process.env.EXTERNAL_API_BASE_URL = 'http://127.0.0.1:0';
process.env.EXTERNAL_API_TIMEOUT_MS = '5000';
process.env.EXTERNAL_API_CACHE_TTL_MS = '60000';
process.env.OPENROUTESERVICE_API_URL = 'http://127.0.0.1:0';
process.env.OPENROUTESERVICE_API_KEY = '';
process.env.FLETE_BASE_FIJA = '5000';
process.env.FLETE_COSTO_POR_KM = '1200';

const {
  crearServicioEnvio,
  calcularCostoFlete,
  calcularRutaHaversine,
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

test('calcularRutaHaversine: distancia razonable entre dos puntos de Medellin', () => {
  // Medellin centro approx (6.2518, -75.5636) a El Poblado (6.2019, -75.5718)
  const ruta = calcularRutaHaversine(6.2518, -75.5636, 6.2019, -75.5718, true);
  assert.ok(ruta.distancia_km > 0);
  assert.ok(ruta.distancia_km < 20);
  assert.ok(ruta.tiempo_min > 0);
  assert.equal(ruta.proveedor, 'haversine-fallback');
  assert.ok(ruta.aviso.includes('estimacion'));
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

test('geocodificarDireccion: servicio se instancia y expone metodos (entorno de prueba)', async () => {
  const servidorMock = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify([{
      lat: '6.25184',
      lon: '-75.56359',
      display_name: 'Calle 10, Medellin, Colombia',
      name: 'Calle 10',
    }]));
  });
  await new Promise((resolve) => servidorMock.listen(0, '127.0.0.1', resolve));
  try {
    const servicio = crearServicioEnvio();
    assert.ok(servicio);
    assert.ok(typeof servicio.geocodificar === 'function');
    assert.ok(typeof servicio.cotizar === 'function');
    assert.ok(typeof servicio.listarCotizaciones === 'function');
  } finally {
    servidorMock.close();
  }
});

test('geocodificarDireccion: error de conexion a API externa -> 502', async () => {
  const servicio = crearServicioEnvio();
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
  const servicio = crearServicioEnvio();
  await assert.rejects(
    servicio.cotizar('Calle 10, Medellin', 'Calle 20, Medellin'),
    (error) => {
      assert.equal(error.statusCode, 502);
      assert.equal(error.code, 'API_EXTERNA_NO_DISPONIBLE');
      return true;
    }
  );
});

test('registrarCotizacion: esquema pendiente -> 501', async () => {
  const servicio = crearServicioEnvio();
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
      assert.equal(error.statusCode, 501);
      assert.equal(error.code, 'ESQUEMA_COTIZACIONES_PENDIENTE');
      return true;
    }
  );
});

test('listarCotizaciones: esquema pendiente -> 501', async () => {
  const servicio = crearServicioEnvio();
  await assert.rejects(
    servicio.listarCotizaciones({ page: 1, limit: 10 }),
    (error) => {
      assert.equal(error.statusCode, 501);
      assert.equal(error.code, 'ESQUEMA_COTIZACIONES_PENDIENTE');
      return true;
    }
  );
});
