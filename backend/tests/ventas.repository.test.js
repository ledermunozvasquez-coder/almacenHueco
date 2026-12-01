const test = require('node:test');
const assert = require('node:assert/strict');
const repository = require('../src/repositories/ventas.repository');

test('listar filtra ventas con parámetros, paginación y orden estable', async () => {
  const consultas = [];
  const connection = {
    async execute(sql, parametros) {
      consultas.push({ sql, parametros });
      if (sql.includes('COUNT(*)')) return [[{ total: 1 }]];
      return [[{
        id_venta: 1,
        codigo: 'VT-001',
        total: '125',
      }]];
    },
  };

  const resultado = await repository.listar({
    page: 2,
    limit: 5,
    q: 'a%_',
    estado: 'ACTIVA',
    desde: '2026-09-01',
    hasta: '2026-09-30',
    cliente: 'Ana',
    fecha: undefined,
  }, connection);

  assert.equal(resultado.meta.total, 1);
  assert.equal(consultas.length, 2);
  assert.match(consultas[0].sql, /DATE_ADD\(\?, INTERVAL 1 DAY\)/);
  assert.match(consultas[0].sql, /ORDER BY v\.fecha_creacion DESC, v\.id DESC/);
  assert.match(consultas[0].sql, /LIMIT \? OFFSET \?/);
  assert.ok(consultas[0].parametros.includes('%a%_%'));
  assert.ok(consultas[0].parametros.includes('ACTIVA'));
  assert.ok(consultas[0].parametros.includes('2026-09-30'));
  assert.equal(consultas[0].parametros.at(-2), 5);
  assert.equal(consultas[0].parametros.at(-1), 5);
});

test('obtenerPorId consulta cabecera y líneas con parámetros', async () => {
  const consultas = [];
  const connection = {
    async execute(sql, parametros) {
      consultas.push({ sql, parametros });
      return sql.includes('Detalle_Venta')
        ? [[{ id_detalle: 7, id_producto: 3, subtotal: '50' }]]
        : [[{ id_venta: 1, total: '50' }]];
    },
  };

  const venta = await repository.obtenerPorId(1, connection);
  assert.equal(venta.detalles[0].id_detalle, 7);
  assert.deepEqual(consultas.map((consulta) => consulta.parametros), [[1], [1]]);
});
