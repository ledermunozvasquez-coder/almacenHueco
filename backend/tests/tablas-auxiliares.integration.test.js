const test = require('node:test');
const assert = require('node:assert/strict');
process.env.JWT_SECRET = process.env.JWT_SECRET || 'integration-only-secret-for-tests-32chars';

const jwt = require('jsonwebtoken');
const app = require('../src/config/app');
const entorno = require('../src/config/entorno');
const { cerrarPool } = require('../src/config/base-datos');
const { assertSafeTestDatabase } = require('./helpers/integration-database');

test('las tablas auxiliares crean, editan parcialmente y eliminan en MySQL', {
  skip: process.env.RUN_DB_INTEGRATION !== '1',
}, async (t) => {
  assertSafeTestDatabase();
  const server = app.listen(0);
  t.after(async () => {
    server.close();
    await cerrarPool();
  });
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}/api/v1`;
  // El usuario 1 de schema.sql es el Administrador.
  const token = jwt.sign({ sub: '1' }, entorno.jwtSecret, { expiresIn: '1h' });
  async function pedir(metodo, ruta, cuerpo) {
    const respuesta = await fetch(`${base}${ruta}`, {
      method: metodo,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(cuerpo ? { 'Content-Type': 'application/json' } : {}),
      },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
    return { status: respuesta.status, ...(await respuesta.json()) };
  }

  const sufijo = Date.now().toString().slice(-8);
  const casos = [
    ['tipo-clientes', 'id_tipo_cliente', { nombre: `Tipo ${sufijo}`, porcentaje: 15 }, { porcentaje: 18 }],
    ['impuestos', 'id_impuesto', { nombre: `Imp ${sufijo}`, porcentaje: 5 }, { porcentaje: 8 }],
    ['metodos-pago', 'id_metodo_pago', { nombre: `Pago ${sufijo}` }, { descripcion: 'Editado' }],
  ];
  for (const [ruta, campoId, nuevo, cambio] of casos) {
    const creado = await pedir('POST', `/${ruta}`, nuevo);
    assert.equal(creado.status, 201, `crear ${ruta}`);
    const url = `/${ruta}/${creado.data[campoId]}`;

    const editado = await pedir('PUT', url, cambio);
    assert.equal(editado.status, 200, `editar ${ruta}`);
    assert.equal(editado.data.nombre, nuevo.nombre, 'la edición parcial conserva el nombre');

    const repetido = await pedir('POST', `/${ruta}`, nuevo);
    assert.equal(repetido.status, 409, `duplicado en ${ruta}`);
    assert.equal((await pedir('DELETE', url)).status, 200, `eliminar ${ruta}`);
  }

  for (const ruta of ['tipo-clientes', 'impuestos', 'devoluciones']) {
    assert.equal((await pedir('GET', `/${ruta}?estado=${ruta === 'tipo-clientes' ? 'activa' : 'activo'}`)).status, 200);
  }

  const enUso = await pedir('DELETE', '/tipo-clientes/1');
  assert.equal(enUso.status, 409);
  assert.equal(enUso.error.code, 'REGISTRO_EN_USO');

  const devolucion = await pedir('POST', '/devoluciones', {
    id_venta: 1, id_cliente: 2, fecha: '2026-09-10', motivo: 'Talla incorrecta',
  });
  assert.equal(devolucion.status, 201);
  const urlDevolucion = `/devoluciones/${devolucion.data.id_devolucion}`;
  const inactiva = await pedir('PATCH', `${urlDevolucion}/estado`, { estado: 'inactivo' });
  assert.equal(inactiva.data.estado, 'inactivo');
  assert.equal(inactiva.data.motivo, 'Talla incorrecta', 'cambiar estado no altera el motivo');
  assert.equal((await pedir('DELETE', urlDevolucion)).status, 200);
});
